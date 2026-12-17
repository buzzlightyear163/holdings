import { CONFIG } from "../config";
import { fetchTokens, isSingleStock, splitName, type JupToken } from "./jup";
import { isOnCurve } from "./curve";
import { mapLimit, rpc, TOKEN_2022, TOKEN_PROGRAM, USDC, WSOL } from "./rpc";

/* ------------------------------------------------------------------ */
/* What the treasury holds right now                                   */
/* ------------------------------------------------------------------ */
export type Position = {
  mint: string;
  symbol: string;
  company: string;
  issuer: string;
  amount: number;
  price: number;
  value: number;
  change: number;
};

export type Holdings = { sol: number; positions: Position[]; value: number };

type ParsedTokenAccount = {
  account: { data: { parsed: { info: { mint: string; tokenAmount: { uiAmount: number | null; uiAmountString: string } } } } };
};

export async function tokenBalances(owner: string): Promise<Map<string, number>> {
  const res = await Promise.all(
    [TOKEN_PROGRAM, TOKEN_2022].map((programId) =>
      rpc<{ value: ParsedTokenAccount[] }>("getTokenAccountsByOwner", [owner, { programId }, { encoding: "jsonParsed", commitment: "confirmed" }]),
    ),
  );
  const out = new Map<string, number>();
  for (const r of res)
    for (const a of r.value) {
      const info = a.account.data.parsed.info;
      const amt = Number(info.tokenAmount.uiAmountString ?? info.tokenAmount.uiAmount ?? 0);
      if (amt > 0) out.set(info.mint, (out.get(info.mint) ?? 0) + amt);
    }
  return out;
}

export async function fetchHoldings(owner: string): Promise<Holdings> {
  const [lamports, balances] = await Promise.all([
    rpc<{ value: number }>("getBalance", [owner, { commitment: "confirmed" }]),
    tokenBalances(owner),
  ]);
  const mints = [...balances.keys()].filter((m) => m !== CONFIG.ca && m !== WSOL && m !== USDC);
  const info = mints.length ? await fetchTokens(mints) : new Map<string, JupToken>();
  const positions: Position[] = [];
  for (const mint of mints) {
    const t = info.get(mint);
    if (!t || !(t.tags ?? []).includes("stocks")) continue;
    const amount = balances.get(mint)!;
    const { company, issuer } = splitName(t.name);
    positions.push({
      mint,
      symbol: t.symbol,
      company,
      issuer,
      amount,
      price: t.usdPrice,
      value: amount * t.usdPrice,
      change: t.stats24h?.priceChange ?? 0,
    });
  }
  positions.sort((a, b) => b.value - a.value);
  const wsol = balances.get(WSOL) ?? 0;
  return { sol: lamports.value / 1e9 + wsol, positions, value: positions.reduce((s, p) => s + p.value, 0) };
}

/* ------------------------------------------------------------------ */
/* What the treasury has done: buys and payouts, read from its txs     */
/* ------------------------------------------------------------------ */
export type Buy = { kind: "buy"; sig: string; time: number; mint: string; symbol: string; amount: number; spentSol: number; spentUsdc: number };
export type Payout = { kind: "payout"; sig: string; time: number; mint: string; symbol: string; amount: number; recipients: number };
export type Activity = { buys: Buy[]; payouts: Payout[]; scanned: number; info: Map<string, JupToken> };

type TokenBal = { mint: string; owner?: string; uiTokenAmount: { uiAmountString?: string; uiAmount: number | null } };
type ParsedTx = {
  blockTime: number | null;
  meta: { err: unknown; fee: number; preBalances: number[]; postBalances: number[]; preTokenBalances?: TokenBal[]; postTokenBalances?: TokenBal[] } | null;
  transaction: { message: { accountKeys: { pubkey: string }[] } };
};

const amt = (b: TokenBal) => Number(b.uiTokenAmount.uiAmountString ?? b.uiTokenAmount.uiAmount ?? 0);

/** Change per (owner, mint) in one transaction. */
function tokenDeltas(meta: NonNullable<ParsedTx["meta"]>) {
  const d = new Map<string, number>();
  const key = (b: TokenBal) => `${b.owner ?? "?"}|${b.mint}`;
  for (const b of meta.preTokenBalances ?? []) d.set(key(b), (d.get(key(b)) ?? 0) - amt(b));
  for (const b of meta.postTokenBalances ?? []) d.set(key(b), (d.get(key(b)) ?? 0) + amt(b));
  return d;
}

export async function fetchActivity(owner: string, limit = 60): Promise<Activity> {
  const sigs = await rpc<{ signature: string; err: unknown; blockTime: number | null }[]>("getSignaturesForAddress", [owner, { limit }]);
  const ok = sigs.filter((s) => !s.err);
  const txs = await mapLimit(ok, 4, (s) =>
    rpc<ParsedTx | null>("getTransaction", [s.signature, { encoding: "jsonParsed", maxSupportedTransactionVersion: 1, commitment: "confirmed" }]).catch(() => null),
  );

  const raw: { sig: string; time: number; deltas: Map<string, number>; solDelta: number }[] = [];
  const mints = new Set<string>();
  txs.forEach((tx, i) => {
    if (!tx?.meta) return;
    const keys = tx.transaction.message.accountKeys.map((k) => k.pubkey);
    const idx = keys.indexOf(owner);
    // SOL change for the treasury, with the network fee added back so fees never look like a buy.
    const fee = idx === 0 ? tx.meta.fee : 0;
    const solDelta = idx >= 0 ? (tx.meta.postBalances[idx] - tx.meta.preBalances[idx] + fee) / 1e9 : 0;
    const deltas = tokenDeltas(tx.meta);
    for (const k of deltas.keys()) mints.add(k.split("|")[1]);
    raw.push({ sig: ok[i].signature, time: (tx.blockTime ?? ok[i].blockTime ?? 0) * 1000, deltas, solDelta });
  });

  mints.delete(WSOL);
  mints.delete(USDC);
  if (CONFIG.ca) mints.delete(CONFIG.ca);
  const info = mints.size ? await fetchTokens([...mints]) : new Map<string, JupToken>();
  const isStock = (m: string) => {
    const t = info.get(m);
    return !!t && (t.tags ?? []).includes("stocks");
  };

  const buys: Buy[] = [];
  const payouts: Payout[] = [];
  for (const r of raw) {
    const mine = (m: string) => r.deltas.get(`${owner}|${m}`) ?? 0;
    const spentSol = -(r.solDelta + mine(WSOL));
    const spentUsdc = -mine(USDC);
    for (const m of mints) {
      if (!isStock(m)) continue;
      const d = mine(m);
      const symbol = info.get(m)!.symbol;
      if (d > 0 && (spentSol > 0.001 || spentUsdc > 0.01)) {
        // Buy: the treasury got the stock and paid SOL or USDC for it.
        buys.push({ kind: "buy", sig: r.sig, time: r.time, mint: m, symbol, amount: d, spentSol: Math.max(0, spentSol), spentUsdc: Math.max(0, spentUsdc) });
      } else if (d < 0 && spentSol > -0.001 && spentUsdc > -0.01) {
        // Payout: the stock left the treasury, landed in normal holder wallets, and nothing came back.
        // A sell (stock out, SOL or USDC in, pool on the other side) is not counted.
        let recipients = 0;
        for (const [k, v] of r.deltas) {
          const [o, mm] = k.split("|");
          if (mm === m && o !== owner && v > 0 && isOnCurve(o)) recipients++;
        }
        if (recipients > 0) payouts.push({ kind: "payout", sig: r.sig, time: r.time, mint: m, symbol, amount: -d, recipients });
      }
    }
  }
  return { buys, payouts, scanned: raw.length, info };
}

export { isSingleStock };
