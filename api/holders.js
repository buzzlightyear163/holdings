// Counts every $HOLDINGS holder that qualifies for a payout, so "Your share" can show a real percentage.
// Needs HELIUS_API_KEY (free plan is enough). Without it the site falls back to an estimate.
// Rules: wallet holds at least `min` tokens, is a normal wallet (not a program address like the
// bonding curve or a pool), and is not the treasury.
import { ed25519 } from "@noble/curves/ed25519.js";

const ALPHA = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
function b58(s) {
  const bytes = [0];
  for (const ch of s) {
    let carry = ALPHA.indexOf(ch);
    if (carry < 0) throw new Error("bad");
    for (let i = 0; i < bytes.length; i++) {
      carry += bytes[i] * 58;
      bytes[i] = carry & 0xff;
      carry >>= 8;
    }
    while (carry) {
      bytes.push(carry & 0xff);
      carry >>= 8;
    }
  }
  for (const ch of s) {
    if (ch !== "1") break;
    bytes.push(0);
  }
  return Uint8Array.from(bytes.reverse());
}
function onCurve(a) {
  try {
    const b = b58(a);
    if (b.length !== 32) return false;
    ed25519.Point.fromBytes(b);
    return true;
  } catch {
    return false;
  }
}

const isAddr = (s) => typeof s === "string" && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s);

export default async function handler(req, res) {
  const key = process.env.HELIUS_API_KEY;
  const { mint, treasury = "", min = "0" } = req.query || {};
  if (!isAddr(mint)) return res.status(400).json({ error: "mint" });
  if (!key) return res.status(501).json({ error: "no HELIUS_API_KEY" });
  const url = `https://mainnet.helius-rpc.com/?api-key=${key}`;
  const call = async (method, params) => {
    const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) });
    const j = await r.json();
    if (j.error) throw new Error(j.error.message);
    return j.result;
  };
  try {
    const supply = await call("getTokenSupply", [mint]);
    const dec = supply.value.decimals;
    const byOwner = new Map();
    for (let page = 1; page <= 40; page++) {
      const r = await call("getTokenAccounts", { mint, page, limit: 1000 });
      const list = r.token_accounts || [];
      for (const a of list) byOwner.set(a.owner, (byOwner.get(a.owner) || 0) + Number(a.amount) / 10 ** dec);
      if (list.length < 1000) break;
    }
    const minN = Number(min) || 0;
    let eligible = 0;
    let holders = 0;
    let excluded = 0;
    for (const [owner, amt] of byOwner) {
      if (amt <= 0) continue;
      if (owner === treasury || !onCurve(owner)) {
        excluded += amt;
        continue;
      }
      if (amt >= minN) {
        eligible += amt;
        holders++;
      }
    }
    res.setHeader("cache-control", "public, s-maxage=60, stale-while-revalidate=120");
    return res.status(200).json({ method: "all-holders", supply: Number(supply.value.uiAmountString), eligible, holders, allHolders: byOwner.size, excluded });
  } catch (e) {
    return res.status(502).json({ error: String(e && e.message ? e.message : e) });
  }
}
