import { CONFIG, TREASURY } from "../config";
import { isOnCurve } from "./curve";
import { rpc } from "./rpc";

export type Eligible = { method: "all-holders" | "estimate"; supply: number; eligible: number; holders?: number };

/** Total $HOLDINGS that would share the next payout. Exact with Helius, estimated without. */
export async function fetchEligible(): Promise<Eligible> {
  const ca = CONFIG.ca;
  try {
    const q = new URLSearchParams({ mint: ca, treasury: TREASURY, min: String(CONFIG.minHolding) });
    const r = await fetch(`/api/holders?${q}`);
    if (r.ok) {
      const j = await r.json();
      if (j.method === "all-holders") return j as Eligible;
    }
  } catch {
    /* fall back below */
  }
  // Estimate: supply minus what the biggest program-owned accounts (curve, pools) and the treasury hold.
  const sup = await rpc<{ value: { uiAmountString: string } }>("getTokenSupply", [ca]);
  const supply = Number(sup.value.uiAmountString);
  const top = await rpc<{ value: { address: string; uiAmountString: string }[] }>("getTokenLargestAccounts", [ca]);
  const accs = await rpc<{ value: ({ data: { parsed?: { info?: { owner?: string } } } } | null)[] }>("getMultipleAccounts", [
    top.value.map((a) => a.address),
    { encoding: "jsonParsed" },
  ]);
  let excluded = 0;
  top.value.forEach((a, i) => {
    const owner = accs.value[i]?.data?.parsed?.info?.owner;
    if (!owner || owner === TREASURY || !isOnCurve(owner)) excluded += Number(a.uiAmountString);
  });
  return { method: "estimate", supply, eligible: Math.max(1, supply - excluded) };
}

type MintAcc = { value: { account: { data: { parsed: { info: { tokenAmount: { uiAmountString: string } } } } } }[] };

export async function walletHoldings(wallet: string): Promise<number> {
  const r = await rpc<MintAcc>("getTokenAccountsByOwner", [wallet, { mint: CONFIG.ca }, { encoding: "jsonParsed", commitment: "confirmed" }]);
  return r.value.reduce((s, a) => s + Number(a.account.data.parsed.info.tokenAmount.uiAmountString || 0), 0);
}
