import { useState, type FormEvent, type ReactNode } from "react";
import { ArrowUpRight, ChevronDown, Search } from "lucide-react";
import { cn } from "../lib/cn";
import { CONFIG, buyLink, solscan, TREASURY } from "../config";
import { Fluted, Logo, Reveal, Rule, SectionHead } from "../components/primitives";
import { scrollToId } from "../components/Header";
import { useData } from "../lib/store";
import { hms, nextUtc, pct, qty, short, usd, usdCompact, useNow } from "../lib/live";
import { isAddress } from "../lib/rpc";
import { fetchEligible, walletHoldings, type Eligible } from "../lib/share";
import { Chip, CaChip } from "./Hero";

/* ------------------------------------------------------------------ */
/* Shared bits                                                         */
/* ------------------------------------------------------------------ */
function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("overflow-hidden rounded-[14px] border border-[#e8e8e8] bg-white", className)}>{children}</div>;
}

function PanelHead({ title, right }: { title: string; right?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#efefef] px-4 py-3">
      <span className="text-[13px] text-ink">{title}</span>
      {right}
    </div>
  );
}

function Empty({ title, sub }: { title: string; sub: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-1.5 px-6 py-12 text-center">
      <span className="text-[15px] text-ink">{title}</span>
      <span className="font-mono text-[12px] text-soft tnum">{sub}</span>
    </div>
  );
}

function Tx({ sig }: { sig: string }) {
  return (
    <a href={solscan("tx", sig)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-soft hover:text-brand">
      {short(sig, 4, 4)} <ArrowUpRight className="size-3" />
    </a>
  );
}

const when = (t: number) =>
  new Date(t).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "UTC" }) + " UTC";

function Section({ id, children, className }: { id: string; children: ReactNode; className?: string }) {
  return (
    <section id={id} className={cn("relative", className)}>
      {children}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 1. Today's stock: the full race                                     */
/* ------------------------------------------------------------------ */
const STEPS = [
  { n: "01", t: "Fees in", d: "Every $HOLDINGS trade pays pump.fun creator fees. They go to the treasury wallet." },
  { n: "02", t: "The race", d: "All day, every verified single-company stock token on Jupiter races on volume. Funds, gold and leveraged tokens don't count." },
  { n: "03", t: "The close", d: `At the US close (${CONFIG.buyTimeUTC} UTC) the leader locks. The treasury buys it with the day's fees.` },
  { n: "04", t: "The open", d: `At the next US open (${CONFIG.payoutTimeUTC} UTC) the shares go out to holders, pro rata.` },
];

export function Today() {
  const { race, iv, setIv } = useData();
  const now = useNow();
  const list = race.data ?? [];
  const top = list.slice(0, 10);
  const max = top[0]?.volume || 1;
  const lock = nextUtc(CONFIG.buyTimeUTC, now);
  return (
    <Section id="today">
      <div className="py-16 md:py-20">
        <SectionHead
          eyebrow="Today's stock"
          title="Always today's hottest stock"
          lede="It doesn't pick a favourite. Whatever traded the most on Solana when the US market closes is what it buys. Tomorrow it can be something else."
        />
        <Reveal kind="up" delay={0.15} className="mx-auto mt-10 max-w-[1000px] px-3 md:px-6">
          <Panel>
            <PanelHead
              title={`The race · ranked by ${iv} volume`}
              right={
                <div className="flex items-center gap-3">
                  <span className="font-mono text-[11.5px] text-soft tnum">Locks in {hms(lock - now)}</span>
                  <div role="tablist" className="inline-flex rounded-md bg-[#f4f4f4] p-0.5 font-mono text-[11px]">
                    {(["24h", "1h"] as const).map((k) => (
                      <button
                        key={k}
                        role="tab"
                        aria-selected={iv === k}
                        onClick={() => setIv(k)}
                        className={cn("rounded-[5px] px-2 py-[3px]", iv === k ? "bg-white text-ink shadow-[0_0_0_1px_#e8e8e8]" : "text-soft hover:text-ink")}
                      >
                        {k}
                      </button>
                    ))}
                  </div>
                </div>
              }
            />
            <div className="overflow-x-auto">
              <table className="w-full font-mono text-[12.5px] tnum">
                <thead>
                  <tr className="border-b border-[#f2f2f2] text-left text-[11px] text-muted-foreground">
                    <th className="w-8 py-2.5 pl-4 font-normal sm:w-10">#</th>
                    <th className="py-2.5 font-normal">Stock</th>
                    <th className="hidden py-2.5 text-right font-normal sm:table-cell">Price</th>
                    <th className="hidden py-2.5 text-right font-normal sm:table-cell">{iv}</th>
                    <th className="py-2.5 pl-3 pr-4 text-right font-normal sm:w-[34%] sm:pl-6 sm:text-left">Volume</th>
                  </tr>
                </thead>
                <tbody>
                  {top.length
                    ? top.map((s, i) => (
                        <tr key={s.mint} className={cn("border-b border-[#f6f6f6] last:border-0", i === 0 && "bg-mist/60")}>
                          <td className={cn("py-2.5 pl-4", i === 0 ? "text-brand" : "text-muted-foreground")}>{i + 1}</td>
                          <td className="py-2.5">
                            <a href={`https://jup.ag/tokens/${s.mint}`} target="_blank" rel="noreferrer" className="flex items-center gap-2.5 hover:text-brand">
                              <Chip s={s.symbol} />
                              <span className="truncate font-sans text-[13px] text-ink">{s.company}</span>
                              <span className="hidden text-[10.5px] text-muted-foreground md:inline">{s.issuer}</span>
                              {i === 0 && <span className="hidden rounded bg-brand px-1.5 py-px text-[10px] text-white sm:inline">Tonight&apos;s buy</span>}
                            </a>
                          </td>
                          <td className="hidden py-2.5 text-right text-ink sm:table-cell">{usd(s.price)}</td>
                          <td className={cn("hidden py-2.5 text-right sm:table-cell", s.change >= 0 ? "text-up" : "text-down")}>{pct(s.change)}</td>
                          <td className="py-2.5 pl-3 pr-4 sm:pl-6">
                            <div className="flex items-center justify-end gap-3">
                              <span className="hidden h-[8px] flex-1 overflow-hidden rounded-[2px] bg-[#f4f4f4] sm:block">
                                <span className={cn("bar-in block h-full rounded-[2px]", i === 0 ? "bg-brand" : "bg-[#d4d4d4]")} style={{ width: `${Math.max(2, (s.volume / max) * 100)}%` }} />
                              </span>
                              <span className="w-[62px] text-right text-soft">{usdCompact(s.volume)}</span>
                            </div>
                          </td>
                        </tr>
                      ))
                    : Array.from({ length: 6 }, (_, i) => (
                        <tr key={i}>
                          <td colSpan={5} className="px-4 py-2">
                            <span className="skel block h-[18px]" />
                          </td>
                        </tr>
                      ))}
                </tbody>
              </table>
            </div>
            <div className="border-t border-[#efefef] px-4 py-2.5 font-mono text-[10.5px] text-muted-foreground">
              Source: Jupiter trending and most-traded lists, verified stock tokens only. Refreshes every 30 seconds.
            </div>
          </Panel>
        </Reveal>
      </div>
      <Rule marks={[25, 50, 75]} />
      <div className="grid md:grid-cols-4">
        {STEPS.map((s, i) => (
          <Reveal key={s.n} kind="clip" delay={i * 0.08} className={cn("flex flex-col gap-2 px-6 py-8", i > 0 && "border-t border-line md:border-l md:border-t-0")}>
            <span className="font-mono text-[11px] text-brand">{s.n}</span>
            <span className="h-display text-[20px] text-ink">{s.t}</span>
            <span className="text-[14px] leading-[21px] text-soft">{s.d.replace("$HOLDINGS", CONFIG.ticker)}</span>
          </Reveal>
        ))}
      </div>
      <Rule full />
    </Section>
  );
}

/* ------------------------------------------------------------------ */
/* 2. Portfolio                                                        */
/* ------------------------------------------------------------------ */
export function Portfolio() {
  const { holdings, activity, sol } = useData();
  const now = useNow();
  const t = TREASURY;
  const h = holdings.data;
  const a = activity.data;
  const total = h?.value || 0;
  const spentSol = a?.buys.reduce((s, b) => s + b.spentSol, 0) ?? 0;
  const spentUsdc = a?.buys.reduce((s, b) => s + b.spentUsdc, 0) ?? 0;
  const buy = nextUtc(CONFIG.buyTimeUTC, now);
  const stats: [string, string][] = [
    ["Holdings value", t && h ? usd(h.value) : "$0"],
    ["Cash", t && h ? `${h.sol.toFixed(3)} SOL` : "—"],
    ["Spent on stocks", t && a ? (spentSol === 0 && spentUsdc > 0 ? `${spentUsdc.toFixed(2)} USDC` : `${spentSol.toFixed(2)} SOL`) : "0 SOL"],
    ["Payouts sent", t && a ? String(a.payouts.length) : "0"],
  ];
  return (
    <Section id="portfolio">
      <div className="py-16 md:py-20">
        <SectionHead eyebrow="Portfolio" title="What the coin owns right now" lede="Read straight from the treasury wallet on Solana. Nothing here is typed in by hand." />
        <Reveal kind="up" delay={0.15} className="mx-auto mt-10 max-w-[1000px] px-3 md:px-6">
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[14px] border border-[#e8e8e8] bg-[#efefef] md:grid-cols-4">
            {stats.map(([k, v]) => (
              <div key={k} className="bg-white px-4 py-4">
                <div className="text-[11px] text-muted-foreground">{k}</div>
                <div className="mt-1 font-mono text-[21px] text-ink tnum">{v}</div>
              </div>
            ))}
          </div>
          <Panel className="mt-3">
            <PanelHead
              title="Positions"
              right={
                t ? (
                  <a href={solscan("account", t)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-mono text-[11px] text-soft hover:text-ink">
                    Treasury {short(t, 6, 6)} <ArrowUpRight className="size-3" />
                  </a>
                ) : (
                  <span className="font-mono text-[11px] text-muted-foreground">Treasury posts at launch</span>
                )
              }
            />
            {t && h && h.positions.length ? (
              <div className="overflow-x-auto">
                <table className="w-full font-mono text-[12.5px] tnum">
                  <thead>
                    <tr className="border-b border-[#f2f2f2] text-left text-[11px] text-muted-foreground">
                      <th className="py-2.5 pl-4 font-normal">Stock</th>
                      <th className="py-2.5 text-right font-normal">Shares</th>
                      <th className="hidden py-2.5 text-right font-normal sm:table-cell">Price</th>
                      <th className="hidden py-2.5 text-right font-normal sm:table-cell">24h</th>
                      <th className="py-2.5 pr-4 text-right font-normal md:pr-0">Value</th>
                      <th className="hidden w-[22%] py-2.5 pl-6 pr-4 font-normal md:table-cell">Weight</th>
                    </tr>
                  </thead>
                  <tbody>
                    {h.positions.map((p) => (
                      <tr key={p.mint} className="border-b border-[#f6f6f6] last:border-0">
                        <td className="py-3 pl-4">
                          <a href={solscan("token", p.mint)} target="_blank" rel="noreferrer" className="flex items-center gap-2.5 hover:text-brand">
                            <Chip s={p.symbol} />
                            <span className="hidden font-sans text-[13px] text-ink sm:inline">{p.company}</span>
                          </a>
                        </td>
                        <td className="py-3 text-right text-ink">{qty(p.amount)}</td>
                        <td className="hidden py-3 text-right text-soft sm:table-cell">{usd(p.price)}</td>
                        <td className={cn("hidden py-3 text-right sm:table-cell", p.change >= 0 ? "text-up" : "text-down")}>{pct(p.change)}</td>
                        <td className="py-3 pr-4 text-right text-ink md:pr-0">{usd(p.value)}</td>
                        <td className="hidden py-3 pl-6 pr-4 md:table-cell">
                          <div className="flex items-center gap-2">
                            <span className="h-[6px] flex-1 overflow-hidden rounded-full bg-[#f2f2f2]">
                              <span className="block h-full rounded-full bg-brand" style={{ width: `${total ? (p.value / total) * 100 : 0}%` }} />
                            </span>
                            <span className="w-10 text-right text-[11px] text-soft">{total ? ((p.value / total) * 100).toFixed(0) : 0}%</span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-[#efefef] bg-[#fcfcfc]">
                      <td className="py-2.5 pl-4 text-soft" colSpan={2}>
                        Total{sol.data && h ? ` · plus ${usd(h.sol * sol.data)} in SOL` : ""}
                      </td>
                      <td className="hidden sm:table-cell" colSpan={2} />
                      <td className="py-2.5 pr-4 text-right text-ink md:pr-0">{usd(total)}</td>
                      <td className="hidden md:table-cell" />
                    </tr>
                  </tfoot>
                </table>
              </div>
            ) : t && holdings.loading ? (
              <div className="p-4">
                <span className="skel block h-[80px]" />
              </div>
            ) : (
              <Empty
                title={a && a.buys.length ? "Everything was paid out. Next buy at the close" : "First buy: tonight"}
                sub={<>at the US close · {CONFIG.buyTimeUTC} UTC · in {hms(buy - now)}</>}
              />
            )}
          </Panel>
          {holdings.error && <p className="mt-2 font-mono text-[11px] text-down">Solana RPC didn&apos;t answer. Retrying…</p>}
        </Reveal>
      </div>
      <Rule full />
    </Section>
  );
}

/* ------------------------------------------------------------------ */
/* 3. Buys                                                             */
/* ------------------------------------------------------------------ */
export function Buys() {
  const { activity } = useData();
  const now = useNow();
  const t = TREASURY;
  const a = activity.data;
  const buy = nextUtc(CONFIG.buyTimeUTC, now);
  return (
    <Section id="buys">
      <div className="py-16 md:py-20">
        <SectionHead eyebrow="Buys" title="Every buy, on-chain" lede="Each row is a real swap from the treasury wallet. Click through to Solscan and check it." />
        <Reveal kind="up" delay={0.15} className="mx-auto mt-10 max-w-[1000px] px-3 md:px-6">
          <Panel>
            <PanelHead title="Buy history" right={<span className="font-mono text-[11px] text-muted-foreground">{t && a ? `${a.buys.length} buys · last ${a.scanned} txs read` : "Treasury posts at launch"}</span>} />
            {t && a && a.buys.length ? (
              <div className="overflow-x-auto">
                <table className="w-full font-mono text-[12.5px] tnum">
                  <thead>
                    <tr className="border-b border-[#f2f2f2] text-left text-[11px] text-muted-foreground">
                      <th className="py-2.5 pl-4 font-normal">When</th>
                      <th className="py-2.5 font-normal">Bought</th>
                      <th className="hidden py-2.5 text-right font-normal sm:table-cell">Shares</th>
                      <th className="py-2.5 text-right font-normal">Paid</th>
                      <th className="py-2.5 pl-6 pr-4 text-right font-normal">Tx</th>
                    </tr>
                  </thead>
                  <tbody>
                    {a.buys.map((b) => (
                      <tr key={b.sig + b.mint} className="border-b border-[#f6f6f6] last:border-0">
                        <td className="py-2.5 pl-4 text-soft">{when(b.time)}</td>
                        <td className="py-2.5">
                          <Chip s={b.symbol} />
                        </td>
                        <td className="hidden py-2.5 text-right text-ink sm:table-cell">{qty(b.amount)}</td>
                        <td className="py-2.5 text-right text-ink">{b.spentSol >= 0.001 ? `${b.spentSol.toFixed(3)} SOL` : `${b.spentUsdc.toFixed(2)} USDC`}</td>
                        <td className="py-2.5 pl-6 pr-4 text-right">
                          <Tx sig={b.sig} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : t && activity.loading ? (
              <div className="p-4">
                <span className="skel block h-[80px]" />
              </div>
            ) : (
              <Empty title="No buys yet" sub={<>first buy at the US close · in {hms(buy - now)}</>} />
            )}
          </Panel>
        </Reveal>
      </div>
      <Rule full />
    </Section>
  );
}

/* ------------------------------------------------------------------ */
/* 4. Payouts                                                          */
/* ------------------------------------------------------------------ */
export function Payouts() {
  const { activity } = useData();
  const now = useNow();
  const t = TREASURY;
  const a = activity.data;
  const next = nextUtc(CONFIG.payoutTimeUTC, now);
  const rules = [
    ["When", `Every day at the US open, ${CONFIG.payoutTimeUTC} UTC.`],
    ["What", "The shares the treasury bought at the last close. Real stock tokens, sent to your wallet."],
    ["How much", `Pro rata: your ${CONFIG.ticker} balance against every wallet that qualifies.`],
    ["Who", `Wallets holding at least ${CONFIG.minHolding.toLocaleString("en-US")} ${CONFIG.ticker}. The bonding curve, pools and the treasury are left out.`],
  ];
  return (
    <Section id="payouts">
      <div className="py-16 md:py-20">
        <SectionHead eyebrow="Payouts" title="Bought at the close. Paid at the open." lede="Holders don't get more of a memecoin. They get the stock." />
        <Reveal kind="up" delay={0.15} className="mx-auto mt-10 grid max-w-[1000px] gap-3 px-3 md:grid-cols-5 md:px-6">
          <Panel className="md:col-span-2">
            <PanelHead title="Rules" />
            <dl className="divide-y divide-[#f2f2f2]">
              {rules.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[80px_1fr] gap-3 px-4 py-3">
                  <dt className="font-mono text-[11.5px] text-muted-foreground">{k}</dt>
                  <dd className="text-[13.5px] leading-[20px] text-ink">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="border-t border-[#efefef] bg-mist/50 px-4 py-4">
              <div className="font-mono text-[11px] text-soft">Next payout in</div>
              <div className="mt-1 font-mono text-[32px] leading-none text-brand tnum">{hms(next - now)}</div>
            </div>
          </Panel>
          <Panel className="md:col-span-3">
            <PanelHead title="Payout log" right={<span className="font-mono text-[11px] text-muted-foreground">{t && a ? `${a.payouts.length} payouts` : "Treasury posts at launch"}</span>} />
            {t && a && a.payouts.length ? (
              <div className="overflow-x-auto">
                <table className="w-full font-mono text-[12.5px] tnum">
                  <thead>
                    <tr className="border-b border-[#f2f2f2] text-left text-[11px] text-muted-foreground">
                      <th className="py-2.5 pl-4 font-normal">When</th>
                      <th className="py-2.5 font-normal">Stock</th>
                      <th className="hidden py-2.5 text-right font-normal sm:table-cell">Shares out</th>
                      <th className="py-2.5 text-right font-normal">Wallets</th>
                      <th className="py-2.5 pl-6 pr-4 text-right font-normal">Tx</th>
                    </tr>
                  </thead>
                  <tbody>
                    {a.payouts.map((p) => (
                      <tr key={p.sig + p.mint} className="border-b border-[#f6f6f6] last:border-0">
                        <td className="py-2.5 pl-4 text-soft">{when(p.time)}</td>
                        <td className="py-2.5">
                          <Chip s={p.symbol} />
                        </td>
                        <td className="hidden py-2.5 text-right text-ink sm:table-cell">{qty(p.amount)}</td>
                        <td className="py-2.5 text-right text-ink">{p.recipients}</td>
                        <td className="py-2.5 pl-6 pr-4 text-right">
                          <Tx sig={p.sig} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : t && activity.loading ? (
              <div className="p-4">
                <span className="skel block h-[80px]" />
              </div>
            ) : (
              <Empty title="No payouts yet" sub={<>first payout at the US open after the first buy · in {hms(next - now)}</>} />
            )}
          </Panel>
        </Reveal>
      </div>
      <Rule full />
    </Section>
  );
}

/* ------------------------------------------------------------------ */
/* 5. Your share                                                       */
/* ------------------------------------------------------------------ */
type Result = { wallet: string; bal: number; el: Eligible };

export function YourShare() {
  const { holdings } = useData();
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [res, setRes] = useState<Result | null>(null);
  const live = !!CONFIG.ca;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const w = input.trim();
    setErr(null);
    if (!isAddress(w)) return setErr("That doesn't look like a Solana wallet address.");
    if (!live) return setErr(`This works once ${CONFIG.ticker} is live and the CA is set.`);
    setBusy(true);
    try {
      const [bal, el] = await Promise.all([walletHoldings(w), fetchEligible()]);
      setRes({ wallet: w, bal, el });
    } catch {
      setErr("Couldn't read the holders from Solana right now. Try again in a few seconds.");
    } finally {
      setBusy(false);
    }
  };

  const h = holdings.data;
  const qualifies = res ? res.bal >= CONFIG.minHolding : false;
  const share = res && qualifies ? res.bal / Math.max(res.el.eligible, res.bal) : 0;

  return (
    <Section id="yours">
      <div className="py-16 md:py-20">
        <SectionHead eyebrow="Your share" title="See your cut of the next payout" lede="Paste a wallet. It reads your balance and every qualifying holder from Solana, then works out your part of what the treasury holds now." />
        <Reveal kind="up" delay={0.15} className="mx-auto mt-10 max-w-[760px] px-3 md:px-6">
          <Panel>
            <form onSubmit={submit} className="flex flex-col gap-2 p-3 sm:flex-row">
              <label className="relative flex-1">
                <span className="sr-only">Wallet address</span>
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Paste your Solana wallet"
                  spellCheck={false}
                  className="h-[42px] w-full rounded-md border border-[#e5e5e5] bg-[#fcfcfc] pl-9 pr-3 font-mono text-[13px] text-ink outline-none transition-shadow placeholder:text-muted-foreground focus:border-brand focus:shadow-[0_0_0_3px_var(--sel)]"
                />
              </label>
              <button type="submit" disabled={busy} className="btn btn-primary">
                {busy ? "Reading…" : "Check my share"}
              </button>
            </form>
            {err && <p className="px-4 pb-3 font-mono text-[12px] text-down">{err}</p>}
            {res && (
              <div className="swap-in border-t border-[#efefef]">
                <div className="grid grid-cols-2 gap-px bg-[#efefef] md:grid-cols-3">
                  <Stat k={`Your ${CONFIG.ticker}`} v={qty(res.bal)} />
                  <Stat k="Share of the payout" v={qualifies ? `${(share * 100).toFixed(share < 0.001 ? 4 : 2)}%` : "0%"} />
                  <Stat k="Worth if paid now" v={qualifies && h ? usd(h.value * share) : "$0"} accent />
                </div>
                <div className="px-4 py-3 text-[13px] leading-[20px] text-soft">
                  {qualifies ? (
                    <>
                      <span className="text-ink">You qualify.</span> {short(res.wallet, 4, 4)} holds {qty(res.bal)} of {qty(res.el.eligible)} qualifying {CONFIG.ticker}
                      {res.el.holders ? ` across ${res.el.holders} wallets` : ""}.
                    </>
                  ) : (
                    <>
                      <span className="text-ink">Not yet.</span> Payouts go to wallets with at least {CONFIG.minHolding.toLocaleString("en-US")} {CONFIG.ticker}. You need{" "}
                      {qty(Math.max(0, CONFIG.minHolding - res.bal))} more.
                    </>
                  )}
                </div>
                {qualifies && h && h.positions.length > 0 && (
                  <ul className="divide-y divide-[#f4f4f4] border-t border-[#efefef] font-mono text-[12px] tnum">
                    {h.positions.map((p) => (
                      <li key={p.mint} className="flex items-center gap-3 px-4 py-2">
                        <Chip s={p.symbol} />
                        <span className="flex-1 text-soft">{qty(p.amount * share)} shares</span>
                        <span className="text-ink">{usd(p.value * share)}</span>
                      </li>
                    ))}
                  </ul>
                )}
                <p className="border-t border-[#efefef] px-4 py-2.5 font-mono text-[10.5px] text-muted-foreground">
                  {res.el.method === "all-holders"
                    ? "Counted from every holder on-chain. Updates every minute."
                    : "Estimate: supply minus the bonding curve, pools and treasury. Small wallets under the minimum make your real share a bit bigger."}{" "}
                  The next buy at the close adds to this.
                </p>
              </div>
            )}
          </Panel>
          {!live && <p className="mt-3 text-center font-mono text-[11.5px] text-muted-foreground">Goes live with the CA at launch.</p>}
        </Reveal>
      </div>
      <Rule full />
    </Section>
  );
}

function Stat({ k, v, accent }: { k: string; v: string; accent?: boolean }) {
  return (
    <div className="bg-white px-4 py-4">
      <div className="text-[11px] text-muted-foreground">{k}</div>
      <div className={cn("mt-1 font-mono text-[21px] tnum", accent ? "text-brand" : "text-ink")}>{v}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 6. FAQ                                                              */
/* ------------------------------------------------------------------ */
const FAQ: [string, string][] = [
  [
    "Are these real stocks?",
    "They're tokenized stocks on Solana, issued by Backpack Securities, xStocks and others. Each issuer sets its own terms for what backs the token. HOLDINGS buys and holds the token on-chain, and every buy is on Solscan.",
  ],
  ["How is today's stock picked?", `At the US close (${CONFIG.buyTimeUTC} UTC) the treasury buys the verified single-company stock token with the most volume on Jupiter. Index funds, gold and leveraged tokens are left out. The race is live on this page all day.`],
  ["Where does the money come from?", `The pump.fun creator fees from ${CONFIG.ticker} trading. All of it goes into the day's stock.`],
  ["When do I get paid?", `Every day at the US open (${CONFIG.payoutTimeUTC} UTC). The shares bought at the last close are split pro rata between qualifying holders and sent to their wallets.`],
  [
    "Why is there a minimum?",
    `Each new stock needs a token account in your wallet, and opening one costs about 0.002 SOL. Below ${CONFIG.minHolding.toLocaleString("en-US")} ${CONFIG.ticker} the payout would be worth less than that.`,
  ],
  ["Is anything on this page made up?", "No. Prices and volume come live from Jupiter. The portfolio, buys and payouts are read from the treasury wallet on Solana. Before the first buy those parts are empty."],
  ["What's coming next?", "Holder votes on tomorrow's stock, extra buys on big earnings nights, and fully automatic buys and payouts."],
];

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <Section id="faq">
      <div className="py-16 md:py-20">
        <SectionHead eyebrow="FAQ" title="Questions" />
        <div className="mx-auto mt-10 max-w-[760px] px-3 md:px-6">
          <div className="divide-y divide-[#efefef] overflow-hidden rounded-[14px] border border-[#e8e8e8] bg-white">
            {FAQ.map(([q, a], i) => (
              <div key={q}>
                <button className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>
                  <span className="text-[15px] text-ink">{q}</span>
                  <ChevronDown className={cn("size-4 shrink-0 text-soft transition-transform", open === i && "rotate-180")} />
                </button>
                {open === i && <p className="swap-in px-5 pb-5 text-[14.5px] leading-[22px] text-soft">{a}</p>}
              </div>
            ))}
          </div>
        </div>
      </div>
      <Rule full />
    </Section>
  );
}

/* ------------------------------------------------------------------ */
/* 7. CTA + footer                                                     */
/* ------------------------------------------------------------------ */
export function Cta() {
  return (
    <section className="relative overflow-hidden">
      <Fluted tone="cta" ribs={26} />
      <div className="relative flex flex-col items-center px-6 py-20 text-center md:py-24">
        <h2 className="h-display max-w-[640px] text-balance text-[34px] leading-[1.08] text-white md:text-[48px]">Hold the meme. Get the stock.</h2>
        <p className="mt-4 max-w-[460px] text-[16px] leading-6 text-white/80">Every day, the most-traded stock on Solana. Bought at the close, paid at the open.</p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <a href={buyLink()} target="_blank" rel="noreferrer" className="btn btn-light">
            Buy {CONFIG.ticker}
          </a>
          <a href="#yours" onClick={(e) => scrollToId("yours", e)} className="btn btn-dark">
            Check my share
          </a>
        </div>
        <CaChip className="mt-6" />
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="relative overflow-hidden">
      <div className="relative z-10 flex flex-col gap-6 px-6 py-10 md:flex-row md:items-start md:justify-between">
        <div className="max-w-[360px]">
          <Logo />
          <p className="mt-3 text-[13px] leading-[20px] text-soft">A memecoin that owns stocks. Not financial advice. Tokenized stocks carry the terms and risks of their issuers.</p>
        </div>
        <div className="flex gap-10 text-[13px]">
          <div className="flex flex-col gap-2">
            <span className="font-mono text-[11px] text-muted-foreground">Site</span>
            {[
              ["today", "Today's stock"],
              ["portfolio", "Portfolio"],
              ["payouts", "Payouts"],
              ["yours", "Your share"],
            ].map(([id, l]) => (
              <a key={id} href={`#${id}`} onClick={(e) => scrollToId(id, e)} className="text-soft hover:text-ink">
                {l}
              </a>
            ))}
          </div>
          <div className="flex flex-col gap-2">
            <span className="font-mono text-[11px] text-muted-foreground">Links</span>
            <a href={buyLink()} target="_blank" rel="noreferrer" className="text-soft hover:text-ink">
              pump.fun
            </a>
            <a href={CONFIG.xUrl} target="_blank" rel="noreferrer" className="text-soft hover:text-ink">
              X
            </a>
            {TREASURY && (
              <a href={solscan("account", TREASURY)} target="_blank" rel="noreferrer" className="text-soft hover:text-ink">
                Treasury
              </a>
            )}
          </div>
        </div>
      </div>
      <div className="relative h-[90px]">
        <Fluted tone="foot" ribs={22} />
      </div>
    </footer>
  );
}
