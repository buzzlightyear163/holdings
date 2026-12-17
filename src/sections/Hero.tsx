import { useState } from "react";
import { ArrowUpRight, Check, Copy } from "lucide-react";
import { cn } from "../lib/cn";
import { CONFIG, buyLink, solscan, TREASURY } from "../config";
import { Fluted, LogoMark, Reveal, Rule, Words } from "../components/primitives";
import { scrollToId } from "../components/Header";
import { useData } from "../lib/store";
import { ago, hms, nextUtc, pct, qty, short, usd, usdCompact, useNow } from "../lib/live";
import type { Stock } from "../lib/jup";

/* ------------------------------------------------------------------ */
/* Hero                                                                */
/* ------------------------------------------------------------------ */
export function Hero() {
  return (
    <section id="top" className="relative">
      <div className="relative overflow-hidden">
        <Fluted tone="hero" ribs={24} className="top-auto h-[52%] md:h-[60%]" />
        <div className="relative mx-auto flex max-w-[920px] flex-col items-center px-5 pt-8 text-center md:pt-[52px]">
          <Reveal
            as="a"
            kind="up"
            href="#today"
            onClick={(e: React.MouseEvent) => scrollToId("today", e)}
            className="group inline-flex items-center gap-2 rounded-full bg-background px-3.5 py-1 text-[12px] leading-[18px] tracking-[.1px] text-soft shadow-[0_0_0_1px_#e5e5e5] transition-shadow hover:shadow-[0_0_0_1px_var(--g-light)]"
          >
            <span className="relative flex size-1.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand opacity-60" />
              <span className="relative inline-flex size-1.5 rounded-full bg-brand" />
            </span>
            <span className="sm:hidden">Live · always today's hottest stock</span>
            <span className="hidden sm:inline">Live on pump.fun · always owns today's most-traded stock</span>
            <ArrowUpRight className="size-3 opacity-50 transition-transform group-hover:-translate-y-px group-hover:translate-x-px" />
          </Reveal>
          <Words as="h1" text="A memecoin that owns stocks." delay={0.08} className="h-display mt-4 text-balance text-[39px] leading-[1.02] text-ink sm:text-[54px] md:mt-5 md:text-[62px]" />
          <Reveal kind="up" delay={0.45}>
            <p className="mt-4 max-w-[560px] text-pretty text-[15.5px] leading-[23px] text-soft sm:hidden">
              Every day at the US close it buys the stock that traded most on Solana. At the open, holders get the shares.
            </p>
            <p className="mt-5 hidden max-w-[560px] text-pretty text-[17px] leading-[26px] text-soft sm:block">
              Every day at the US close, {CONFIG.ticker} turns its creator fees into the tokenized stock that traded the most on Solana. At the next open, the shares go out to holders. Real stocks for holding, not more memecoins.
            </p>
          </Reveal>
          <Reveal kind="up" delay={0.55} className="mt-6 flex flex-wrap items-center justify-center gap-3 md:mt-7">
            <a href={buyLink()} target="_blank" rel="noreferrer" className="btn btn-primary">
              Buy {CONFIG.ticker}
            </a>
            <a href="#portfolio" onClick={(e) => scrollToId("portfolio", e)} className="btn btn-light">
              See the portfolio
            </a>
          </Reveal>
          <Reveal kind="up" delay={0.62}>
            <CaChip />
          </Reveal>
        </div>
        <Reveal kind="scale" delay={0.45} className="relative mx-auto mt-6 max-w-[1040px] px-2.5 pb-12 md:mt-[34px] md:px-4 md:pb-[84px]">
          <div
            id="statement"
            className="relative rounded-[22px] bg-[#f4f4f4] p-2 shadow-[0_0_0_1px_#ececec,0_30px_80px_-30px_color-mix(in_srgb,var(--g-deep)_55%,transparent)] md:p-3"
          >
            <div className="relative overflow-hidden rounded-[14px] border border-[#e6e6e6] bg-white">
              <Statement />
            </div>
          </div>
        </Reveal>
      </div>
      <Rule full />
    </section>
  );
}

/** Contract address with one-click copy. Empty CA = honest placeholder. */
export function CaChip({ className }: { className?: string }) {
  const [copied, setCopied] = useState(false);
  const ca: string = CONFIG.ca;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(ca);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked: the address stays selectable */
    }
  };
  return (
    <div className={cn("mt-4 inline-flex max-w-full items-center gap-2 rounded-full bg-background py-1 pl-1 pr-1 text-[12.5px] shadow-[0_0_0_1px_#e5e5e5]", className)}>
      <span className="rounded-full bg-accent px-2 py-[3px] font-mono text-[10.5px] font-medium text-accent-foreground">CA</span>
      {ca ? (
        <>
          <span className="truncate font-mono text-soft select-all">
            <span className="sm:hidden">{short(ca, 6, 4)}</span>
            <span className="hidden sm:inline">{ca}</span>
          </span>
          <button
            type="button"
            onClick={copy}
            aria-label="Copy contract address"
            className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[12px] text-ink transition-colors hover:bg-[#f4f4f4]"
          >
            {copied ? <Check className="size-3.5 text-brand" /> : <Copy className="size-3.5" />}
            {copied ? "Copied" : "Copy"}
          </button>
        </>
      ) : (
        <span className="pr-3 font-mono text-soft">Posts at launch</span>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* The statement: the app window in the hero                           */
/* ------------------------------------------------------------------ */
function Statement() {
  const { race, race24 } = useData();
  const now = useNow();
  const at = race.at ?? race24.at;
  return (
    <div className="text-left">
      <div className="flex items-center gap-3 border-b border-[#efefef] px-3 py-2.5 md:px-4">
        <LogoMark className="h-[15px] w-auto text-brand" />
        <div className="flex min-w-0 items-center gap-1 overflow-x-auto text-[12.5px] [scrollbar-width:none]">
          {[
            ["today", "Today's stock"],
            ["portfolio", "Portfolio"],
            ["buys", "Buys"],
            ["payouts", "Payouts"],
          ].map(([id, label], i) => (
            <a
              key={id}
              href={`#${id}`}
              onClick={(e) => scrollToId(id, e)}
              className={cn("whitespace-nowrap rounded-md px-2 py-1 transition-colors", i === 0 ? "bg-accent text-accent-foreground" : "text-soft hover:bg-[#f6f6f6] hover:text-ink")}
            >
              {label}
            </a>
          ))}
        </div>
        <span className="ml-auto hidden shrink-0 items-center gap-1.5 rounded-full border border-[#ececec] px-2.5 py-[3px] font-mono text-[10.5px] text-soft sm:inline-flex">
          <span className={cn("size-1.5 rounded-full", race.error && !race.data ? "bg-down" : "bg-brand animate-breathing")} />
          {at ? `Updated ${ago(at, now)}` : race.error ? "Offline" : "Connecting"}
        </span>
      </div>
      <div className="grid gap-3 p-3 md:grid-cols-12 md:p-4">
        <RaceCard className="md:col-span-7" />
        <AccountCard className="md:col-span-5" />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#efefef] px-3 py-2 font-mono text-[10.5px] text-muted-foreground md:px-4">
        <span>Volume: Jupiter · Holdings: Solana mainnet · all live</span>
        <span className="hidden sm:inline">Index funds, gold and leveraged tokens don't count</span>
      </div>
    </div>
  );
}

function Segmented() {
  const { iv, setIv } = useData();
  return (
    <div role="tablist" aria-label="Volume window" className="inline-flex rounded-md bg-[#f4f4f4] p-0.5 font-mono text-[11px]">
      {(["24h", "1h"] as const).map((k) => (
        <button
          key={k}
          role="tab"
          aria-selected={iv === k}
          onClick={() => setIv(k)}
          className={cn("rounded-[5px] px-2 py-[3px] transition-colors", iv === k ? "bg-white text-ink shadow-[0_0_0_1px_#e8e8e8]" : "text-soft hover:text-ink")}
        >
          {k}
        </button>
      ))}
    </div>
  );
}

export function Chip({ s, big }: { s: string; big?: boolean }) {
  return (
    <span className={cn("inline-grid shrink-0 place-items-center rounded-md bg-accent font-mono font-semibold text-accent-foreground", big ? "h-7 min-w-[46px] px-1.5 text-[12px]" : "h-6 min-w-[44px] px-1.5 text-[11px]")}>
      {s.length > 6 ? s.slice(0, 6) : s}
    </span>
  );
}

function RaceCard({ className }: { className?: string }) {
  const { race, iv } = useData();
  const now = useNow();
  const list = race.data ?? [];
  const lead: Stock | undefined = list[0];
  const second = list[1];
  const top = list.slice(0, 5);
  const max = top[0]?.volume || 1;
  const total = list.reduce((s, x) => s + x.volume, 0) || 1;
  const lock = nextUtc(CONFIG.buyTimeUTC, now);
  const dayPct = 100 - ((lock - now) / 86_400_000) * 100;

  return (
    <div className={cn("flex flex-col rounded-lg border border-[#efefef] p-4", className)}>
      <div className="flex items-center justify-between gap-3">
        <span className="text-[12.5px] text-soft">
          Tonight&apos;s buy<span className="hidden sm:inline"> · leading by {iv} volume</span>
        </span>
        <Segmented />
      </div>

      {lead ? (
        <div key={lead.mint + iv} className="swap-in mt-3 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
          <div className="min-w-0">
            <div className="flex items-baseline gap-3">
              <span className="h-display text-[46px] leading-none text-ink md:text-[56px]">{lead.symbol}</span>
              <span className="truncate text-[14px] text-soft">
                {lead.company}
                {lead.issuer && <span className="ml-1.5 rounded border border-[#ececec] px-1.5 py-px font-mono text-[10.5px] text-muted-foreground">{lead.issuer}</span>}
              </span>
            </div>
          </div>
          <div className="text-right font-mono tnum">
            <div className="text-[22px] leading-none text-ink">{usd(lead.price)}</div>
            <div className={cn("mt-1 text-[12.5px]", lead.change >= 0 ? "text-up" : "text-down")}>
              {pct(lead.change)} · {iv}
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-3 flex items-end justify-between">
          <span className="skel h-[52px] w-[150px]" />
          <span className="skel h-[38px] w-[90px]" />
        </div>
      )}

      <div className="mt-4 grid grid-cols-3 divide-x divide-[#efefef] rounded-md border border-[#efefef] font-mono tnum">
        <Fact label={`${iv} volume`} value={lead ? usdCompact(lead.volume) : null} />
        <Fact label="Of all stock vol." value={lead ? `${((lead.volume / total) * 100).toFixed(1)}%` : null} />
        <Fact label={second ? `Ahead of ${second.symbol}` : "Ahead of #2"} value={lead && second ? usdCompact(lead.volume - second.volume) : null} />
      </div>

      <div className="mt-4">
        <div className="flex items-center justify-between font-mono text-[11.5px] tnum">
          <span className="text-soft">Locks at the US close<span className="hidden sm:inline"> · {CONFIG.buyTimeUTC} UTC</span></span>
          <span className="text-ink">{hms(lock - now)}</span>
        </div>
        <div className="mt-1.5 h-[3px] overflow-hidden rounded-full bg-[#f1f1f1]">
          <div className="h-full rounded-full bg-brand transition-[width] duration-1000" style={{ width: `${dayPct}%` }} />
        </div>
      </div>

      <ol className="mt-4 flex flex-col gap-1.5">
        {top.length
          ? top.map((s, i) => (
              <li key={s.mint} className="grid grid-cols-[18px_44px_1fr_64px] items-center gap-2.5 font-mono text-[11.5px] tnum">
                <span className={i === 0 ? "text-brand" : "text-muted-foreground"}>{i + 1}</span>
                <span className={cn("font-semibold", i === 0 ? "text-ink" : "text-soft")}>{s.symbol.length > 6 ? s.symbol.slice(0, 6) : s.symbol}</span>
                <span className="h-[8px] overflow-hidden rounded-[2px] bg-[#f5f5f5]">
                  <span
                    className={cn("bar-in block h-full rounded-[2px]", i === 0 ? "bg-brand" : "bg-[#d4d4d4]")}
                    style={{ width: `${Math.max(3, (s.volume / max) * 100)}%`, animationDelay: `${i * 70}ms` }}
                  />
                </span>
                <span className="text-right text-soft">{usdCompact(s.volume)}</span>
              </li>
            ))
          : Array.from({ length: 5 }, (_, i) => <li key={i} className="skel h-[14px]" />)}
      </ol>
      {race.error && !race.data && <p className="mt-3 font-mono text-[11px] text-down">Jupiter didn&apos;t answer. Retrying…</p>}
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="px-3 py-2">
      <div className="text-[10px] leading-[13px] text-muted-foreground sm:truncate sm:text-[10.5px]">{label}</div>
      <div className="mt-0.5 text-[14px] text-ink">{value ?? <span className="skel inline-block h-[14px] w-[56px] align-middle" />}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Account card: what the treasury owns right now                      */
/* ------------------------------------------------------------------ */
function AccountCard({ className }: { className?: string }) {
  const { holdings, activity, sol } = useData();
  const now = useNow();
  const t = TREASURY;
  const h = holdings.data;
  const a = activity.data;
  const payout = nextUtc(CONFIG.payoutTimeUTC, now);
  const buy = nextUtc(CONFIG.buyTimeUTC, now);
  const hasPositions = !!h && h.positions.length > 0;
  const firstBuy = !a || a.buys.length === 0;

  return (
    <div className={cn("flex flex-col rounded-lg border border-[#efefef] p-4", className)}>
      <div className="flex items-center justify-between gap-3">
        <span className="text-[12.5px] text-soft">Account statement</span>
        {t ? (
          <a href={solscan("account", t)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-mono text-[11px] text-soft hover:text-ink">
            Treasury {short(t)} <ArrowUpRight className="size-3" />
          </a>
        ) : (
          <span className="font-mono text-[11px] text-muted-foreground">
            <span className="hidden sm:inline">Treasury </span>posts at launch
          </span>
        )}
      </div>

      <div className="mt-3">
        <div className="text-[11px] text-muted-foreground">Holdings value</div>
        {t && h ? (
          <div className="mt-1 font-mono text-[34px] leading-none tracking-[-0.02em] text-ink tnum">{usd(h.value)}</div>
        ) : t && holdings.loading ? (
          <span className="skel mt-1 block h-[36px] w-[140px]" />
        ) : (
          <div className="h-display mt-1 text-[34px] leading-none text-[#bdbdbd]">No positions yet</div>
        )}
      </div>

      <div className="mt-4 flex-1">
        {hasPositions ? (
          <ul className="flex flex-col divide-y divide-[#f2f2f2] rounded-md border border-[#efefef]">
            {h!.positions.slice(0, 4).map((p) => (
              <li key={p.mint} className="flex items-center gap-2.5 px-3 py-2 font-mono text-[11.5px] tnum">
                <Chip s={p.symbol} />
                <span className="min-w-0 flex-1 truncate text-soft">{qty(p.amount)} sh</span>
                <span className="text-ink">{usd(p.value)}</span>
                <span className={cn("w-[52px] text-right", p.change >= 0 ? "text-up" : "text-down")}>{pct(p.change)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex h-full min-h-[118px] flex-col items-center justify-center gap-1.5 rounded-md border border-dashed border-[#e2e2e2] bg-[#fcfcfc] px-4 py-5 text-center">
            <span className="text-[13px] text-ink">{firstBuy ? "First buy: tonight" : "Paid out. Next buy at the close"}</span>
            <span className="font-mono text-[11.5px] text-soft tnum">
              at the US close · in {hms(buy - now)}
            </span>
          </div>
        )}
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-[#f2f2f2] pt-3 font-mono text-[11.5px] tnum">
        <Line k="Cash" v={t && h ? `${h.sol.toFixed(3)} SOL${sol.data ? ` · ${usd(h.sol * sol.data)}` : ""}` : "—"} />
        <Line k="Buys" v={t && a ? String(a.buys.length) : "0"} />
        <Line k="Payouts" v={t && a ? String(a.payouts.length) : "0"} />
        <Line k="Next payout" v={hms(payout - now)} strong />
      </dl>
    </div>
  );
}

function Line({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className="flex min-w-0 flex-col">
      <dt className="text-[10.5px] text-muted-foreground">{k}</dt>
      <dd className={cn("truncate", strong ? "text-brand" : "text-ink")}>{v}</dd>
    </div>
  );
}
