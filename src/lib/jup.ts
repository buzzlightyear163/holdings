import { CONFIG } from "../config";

/** Jupiter's public token API. Called straight from the browser (it allows CORS). */
const JUP = "https://lite-api.jup.ag";

type Stats = { priceChange?: number; buyVolume?: number; sellVolume?: number };
export type JupToken = {
  id: string;
  symbol: string;
  name: string;
  usdPrice: number;
  decimals: number;
  icon?: string;
  isVerified?: boolean;
  tags?: string[];
  stats1h?: Stats;
  stats24h?: Stats;
};

export type Interval = "1h" | "24h";

export type Stock = {
  mint: string;
  symbol: string;
  company: string;
  issuer: string;
  price: number;
  change: number;
  volume: number;
};

const vol = (s?: Stats) => (s?.buyVolume ?? 0) + (s?.sellVolume ?? 0);

/** "Anthropic - Backpack Securities" → { company: "Anthropic", issuer: "Backpack" } */
export function splitName(name: string): { company: string; issuer: string } {
  const bp = name.match(/^(.*?)\s+-\s+Backpack Securities$/i);
  if (bp) return { company: bp[1], issuer: "Backpack" };
  const xs = name.match(/^(.*?)\s+xStock$/i);
  if (xs) return { company: xs[1], issuer: "xStocks" };
  const pre = name.match(/^(.*?)\s+PreStocks$/i);
  if (pre) return { company: pre[1], issuer: "PreStocks" };
  const ondo = name.match(/^(.*?)\s+\(Ondo Tokenized\)$/i);
  if (ondo) return { company: ondo[1], issuer: "Ondo" };
  return { company: name, issuer: "" };
}

export function isSingleStock(t: JupToken) {
  if (!(t.tags ?? []).includes("stocks")) return false;
  if (!t.isVerified) return false;
  if ((CONFIG.excludeSymbols as readonly string[]).includes(t.symbol)) return false;
  if (CONFIG.excludeNames.test(t.name)) return false;
  return true;
}

function toStock(t: JupToken, iv: Interval): Stock {
  const s = iv === "1h" ? t.stats1h : t.stats24h;
  const { company, issuer } = splitName(t.name);
  return { mint: t.id, symbol: t.symbol, company, issuer, price: t.usdPrice, change: s?.priceChange ?? 0, volume: vol(s) };
}

async function getJson<T>(url: string): Promise<T> {
  const r = await fetch(url, { headers: { accept: "application/json" } });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.json() as Promise<T>;
}

/**
 * Today's race: every verified single-company stock token on Jupiter's trending and
 * most-traded lists, ranked by real volume for the interval. #1 is what the treasury buys.
 */
export async function fetchRace(iv: Interval): Promise<Stock[]> {
  const lists = await Promise.allSettled([
    getJson<JupToken[]>(`${JUP}/tokens/v2/toptrending/${iv}?limit=100`),
    getJson<JupToken[]>(`${JUP}/tokens/v2/toptraded/${iv}?limit=100`),
  ]);
  const seen = new Map<string, JupToken>();
  for (const l of lists) if (l.status === "fulfilled") for (const t of l.value) if (isSingleStock(t) && !seen.has(t.id)) seen.set(t.id, t);
  if (!seen.size && lists.every((l) => l.status === "rejected")) throw new Error("Jupiter unreachable");
  return [...seen.values()].map((t) => toStock(t, iv)).sort((a, b) => b.volume - a.volume);
}

/** Token info for a list of mints (price, 24h change, name). Max 100 per call. */
export async function fetchTokens(mints: string[]): Promise<Map<string, JupToken>> {
  const out = new Map<string, JupToken>();
  const ids = [...new Set(mints.filter(Boolean))];
  for (let i = 0; i < ids.length; i += 100) {
    const chunk = ids.slice(i, i + 100);
    const list = await getJson<JupToken[]>(`${JUP}/tokens/v2/search?query=${chunk.join(",")}`);
    for (const t of list) out.set(t.id, t);
  }
  return out;
}

export async function fetchTape(): Promise<Stock[]> {
  const info = await fetchTokens(CONFIG.tape.map((t) => t.mint));
  return CONFIG.tape
    .map((t) => info.get(t.mint))
    .filter((t): t is JupToken => !!t)
    .map((t) => toStock(t, "24h"));
}

export async function fetchSolPrice(): Promise<number | null> {
  try {
    const sol = "So11111111111111111111111111111111111111112";
    const j = await getJson<Record<string, { usdPrice: number }>>(`${JUP}/price/v3?ids=${sol}`);
    return j[sol]?.usdPrice ?? null;
  } catch {
    return null;
  }
}
