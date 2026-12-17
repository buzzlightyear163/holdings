/**
 * HOLDINGS – allt du behöver ändra ligger i den här filen.
 *
 * Vid launch: klistra in CA och treasury-adressen nedan, spara och pusha.
 * Sajten börjar då läsa coinen och treasury-plånboken direkt från Solana.
 */
export const CONFIG = {
  name: "Holdings",
  ticker: "$HOLDINGS",

  /** $HOLDINGS kontraktsadress (mint). Tom = sajten visar "CA posts at launch". */
  ca: "",

  /** Treasury-plånboken som köper aktierna och betalar ut dem. Tom = tomt läge. */
  treasury: "",

  /** Länkar */
  xUrl: "https://x.com/",
  /** Lämna tom så byggs pump.fun-länken från CA. */
  buyUrl: "",

  /** Köp varje dag vid US-stängningen (21:00 UTC = 16:00 New York på vintern). Format "HH:MM" i UTC. */
  buyTimeUTC: "21:00",
  /** Utbetalning varje dag vid US-öppningen (14:30 UTC = 09:30 New York på vintern). */
  payoutTimeUTC: "14:30",

  /** Minsta innehav för att få utbetalning (i $HOLDINGS). Skyddar mot ATA-hyran på ca 0,002 SOL per holder. */
  minHolding: 1_000_000,
  /** pump.fun-coins har 1 miljard i supply. */
  totalSupply: 1_000_000_000,

  /** Ticker-raden högst upp. Byt eller lägg till aktier här (symbol + mint från Jupiter). */
  tape: [
    { symbol: "ANT", mint: "ANTBTZQ1EUuTxUs3tfeampxdqTWPHmwyJmcWj4xoAyNe" },
    { symbol: "MU", mint: "MUxEsUKSMACyw5fZf68wxf5FLnZVhtU9CwH8uNNGay1" },
    { symbol: "SKHY", mint: "SKHYhSjuRWHgikq8eRKbtBbpABgJSkd7ytQV14i9EQ3" },
    { symbol: "NVDA", mint: "NVDAVuiB7hwd3m5Wa1JuHNovPaPG6BH1QNztbKFxNjv" },
    { symbol: "SPCX", mint: "SPCXxcqXj6e5dJDVNovHN8744zkbhM2bYudU45BimGb" },
  ],

  /** Räknas inte som "dagens aktie": fonder, index och guld. Bara enskilda bolag. */
  excludeSymbols: ["SPYx", "SPY", "QQQx", "QQQ", "TQQQx", "VTIx", "IWMx", "GLDx", "GLD", "TBLLx", "IEMGx"],
  excludeNames: /(S&P|SP500|Nasdaq|Gold|Silver|Treasury|Trust|ETF|Index|Bond|Short|UltraPro|Leveraged)/i,

  /** Färgtema: "emerald", "ink" eller "copper". */
  theme: "emerald" as "emerald" | "ink" | "copper",

  /** Publik RPC som används om /api/rpc (Helius) inte svarar. */
  publicRpc: "https://solana-rpc.publicnode.com",
} as const;

export const HEADER_OFFSET = 104;

export const NAV = [
  { id: "today", label: "Today's stock" },
  { id: "portfolio", label: "Portfolio" },
  { id: "buys", label: "Buys" },
  { id: "payouts", label: "Payouts" },
  { id: "yours", label: "Your share" },
  { id: "faq", label: "FAQ" },
] as const;

/**
 * Treasury the site reads. Before launch (empty CONFIG.treasury) a test wallet can be passed as
 * ?test-wallet=<address> to check the portfolio, buys and payouts on real data. A banner then says
 * clearly that it's a test view. Once CONFIG.treasury is set the parameter is ignored.
 */
const testWallet = (() => {
  if (CONFIG.treasury || typeof location === "undefined") return "";
  const w = new URLSearchParams(location.search).get("test-wallet") ?? "";
  return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(w) ? w : "";
})();
export const TREASURY: string = CONFIG.treasury || testWallet;
export const IS_TEST = !!testWallet;

export const buyLink = () => CONFIG.buyUrl || (CONFIG.ca ? `https://pump.fun/coin/${CONFIG.ca}` : "https://pump.fun");
export const solscan = (kind: "tx" | "account" | "token", id: string) => `https://solscan.io/${kind}/${id}`;
