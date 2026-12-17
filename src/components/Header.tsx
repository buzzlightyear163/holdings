import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Menu, X } from "lucide-react";
import { cn } from "../lib/cn";
import { CONFIG, HEADER_OFFSET, IS_TEST, NAV, TREASURY, buyLink } from "../config";
import { Logo } from "./primitives";
import { useData } from "../lib/store";
import { pct, usd } from "../lib/live";
import type { Stock } from "../lib/jup";

/** Smooth-scroll to a section id, offset for the sticky header. */
export function scrollToId(id: string, e?: MouseEvent) {
  const el = document.getElementById(id);
  if (!el) return;
  e?.preventDefault();
  const target = () => el.getBoundingClientRect().top + window.scrollY - (id === "top" ? 0 : HEADER_OFFSET);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: target(), behavior: reduced ? "auto" : "smooth" });
  history.replaceState(null, "", id === "top" ? location.pathname : `#${id}`);
}

function useActiveSection() {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    const update = () => {
      let cur: string | null = null;
      for (const item of NAV) {
        const el = document.getElementById(item.id);
        if (el && el.getBoundingClientRect().top - HEADER_OFFSET - 8 <= 0) cur = item.id;
      }
      setActive(cur);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return active;
}

/* ------------------------------------------------------------------ */
/* Ticker tape: live prices from Jupiter                               */
/* ------------------------------------------------------------------ */
function TapeItem({ s }: { s: Stock }) {
  const prev = useRef(s.price);
  const [flash, setFlash] = useState<"" | "flash-up" | "flash-down">("");
  useEffect(() => {
    if (s.price !== prev.current) {
      setFlash(s.price > prev.current ? "flash-up" : "flash-down");
      prev.current = s.price;
      const t = setTimeout(() => setFlash(""), 1200);
      return () => clearTimeout(t);
    }
  }, [s.price]);
  const up = s.change >= 0;
  return (
    <span className={cn("inline-flex items-center gap-2 rounded px-2 py-0.5 font-mono text-[12px] leading-none tnum", flash)}>
      <span className="font-semibold text-ink">{s.symbol}</span>
      <span className="text-soft">{usd(s.price)}</span>
      <span className={up ? "text-up" : "text-down"}>
        {up ? "▲" : "▼"} {pct(s.change).replace("+", "")}
      </span>
    </span>
  );
}

function Tape() {
  const { tape, race24 } = useData();
  const leader = race24.data?.[0];
  const items = tape.data ?? [];
  return (
    <div className="tape relative flex h-[34px] items-center overflow-hidden border-b border-line bg-[#fafafa]">
      <div className="relative z-10 flex h-full shrink-0 items-center gap-2 border-r border-line bg-[#fafafa] pl-4 pr-3 font-mono text-[11px] uppercase tracking-[.08em] text-soft">
        <span className="relative flex size-1.5">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand opacity-60" />
          <span className="relative inline-flex size-1.5 rounded-full bg-brand" />
        </span>
        <span className="hidden sm:inline">Live</span>
        {leader && (
          <span className="normal-case tracking-normal text-ink">
            <span className="hidden md:inline text-soft">Leader · </span>
            <span className="font-semibold">{leader.symbol}</span>
          </span>
        )}
      </div>
      <div className="min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_4%,#000_96%,transparent)]">
        {items.length ? (
          <div className="tape-track flex w-max">
            {[0, 1].map((k) => (
              <div key={k} className="flex shrink-0 items-center gap-6 pr-6" aria-hidden={k === 1}>
                {[...items, ...items].map((s, i) => (
                  <TapeItem key={`${k}-${i}`} s={s} />
                ))}
              </div>
            ))}
          </div>
        ) : (
          <div className="flex items-center gap-6 px-4 font-mono text-[12px] text-muted-foreground">
            {CONFIG.tape.map((t) => (
              <span key={t.symbol}>
                <span className="font-semibold text-soft">{t.symbol}</span> {tape.error ? "offline" : "…"}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const active = useActiveSection();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className={cn("sticky top-0 z-50 border-b transition-colors duration-300", scrolled || open ? "border-line bg-background/90 backdrop-blur-md" : "border-transparent bg-background")}>
      {IS_TEST && (
        <div className="bg-[#111] px-4 py-1.5 text-center font-mono text-[11.5px] text-white">
          Test view: portfolio, buys and payouts below are read from {TREASURY.slice(0, 4)}…{TREASURY.slice(-4)}, not the HOLDINGS treasury.
        </div>
      )}
      <Tape />
      <div className="flex h-[62px] items-center justify-between gap-4 px-5 md:px-6">
        <a href="#top" onClick={(e) => scrollToId("top", e)} aria-label={`${CONFIG.name} home`}>
          <Logo />
        </a>
        <nav aria-label="Sections" className="hidden items-center gap-[20px] lg:flex">
          {NAV.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={(e) => scrollToId(item.id, e)}
              aria-current={active === item.id ? "location" : undefined}
              className={cn("relative whitespace-nowrap text-[14px] leading-[21px] transition-colors hover:text-ink", active === item.id ? "text-ink" : "text-soft")}
            >
              {item.label}
              <span className={cn("absolute -bottom-[21px] left-0 h-[2px] w-full origin-left bg-brand transition-transform duration-300", active === item.id ? "scale-x-100" : "scale-x-0")} />
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <a href={CONFIG.xUrl} target="_blank" rel="noreferrer" aria-label={`${CONFIG.name} on X`} title={`${CONFIG.name} on X`} className="btn btn-light btn-sm w-9 px-0">
            <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
          </a>
          <a href={buyLink()} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm hidden sm:inline-flex">
            Buy {CONFIG.ticker}
          </a>
          <button className="grid size-9 place-items-center rounded-md lg:hidden" aria-label="Menu" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>
      {open && (
        <nav aria-label="Sections" className="max-h-[calc(100dvh-96px)] overflow-y-auto border-t border-line px-5 pb-5 lg:hidden">
          {NAV.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={(e) => {
                setOpen(false);
                scrollToId(item.id, e);
              }}
              className={cn("flex items-center justify-between border-b border-line py-3.5 text-[15px]", active === item.id ? "text-brand" : "text-ink")}
            >
              {item.label}
              {active === item.id && <span className="size-1.5 rounded-full bg-brand" />}
            </a>
          ))}
          <a href={buyLink()} target="_blank" rel="noreferrer" className="btn btn-primary mt-4 w-full">
            Buy {CONFIG.ticker}
          </a>
        </nav>
      )}
    </header>
  );
}
