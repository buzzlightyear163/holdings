// Read-only Solana RPC relay for the HOLDINGS site.
// Uses Helius when HELIUS_API_KEY is set in Vercel (Settings → Environment Variables), else the free public RPC.
// Only read methods are allowed: nothing here can sign or send a transaction.
const OK = new Set([
  "getBalance",
  "getTokenAccountsByOwner",
  "getSignaturesForAddress",
  "getTransaction",
  "getTokenSupply",
  "getTokenLargestAccounts",
  "getMultipleAccounts",
  "getAccountInfo",
  "getSlot",
]);

function upstreams() {
  const key = process.env.HELIUS_API_KEY;
  const list = [];
  if (key) list.push(`https://mainnet.helius-rpc.com/?api-key=${key}`);
  list.push("https://solana-rpc.publicnode.com", "https://api.mainnet-beta.solana.com");
  return list;
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  let b = req.body;
  try {
    if (typeof b === "string") b = JSON.parse(b);
  } catch {
    b = null;
  }
  if (!b || !OK.has(b.method) || !Array.isArray(b.params)) return res.status(400).json({ error: "method not allowed" });
  const body = JSON.stringify({ jsonrpc: "2.0", id: b.id || 1, method: b.method, params: b.params });
  for (const u of upstreams()) {
    try {
      const r = await fetch(u, { method: "POST", headers: { "content-type": "application/json" }, body });
      if (!r.ok) continue;
      const j = await r.json();
      if (j.error) continue;
      const short = b.method === "getTransaction" ? 3600 : 10;
      res.setHeader("cache-control", `public, s-maxage=${short}, stale-while-revalidate=30`);
      return res.status(200).json(j);
    } catch {
      /* try the next upstream */
    }
  }
  return res.status(502).json({ error: "upstream" });
}
