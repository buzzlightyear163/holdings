import { useEffect, useRef, useState } from "react";

export type Live<T> = { data: T | null; error: string | null; loading: boolean; at: number | null };

/** Poll an async source every `ms`. Keeps the last good data if a refresh fails. */
export function useLive<T>(fn: (() => Promise<T>) | null, ms: number, deps: unknown[] = []): Live<T> {
  const [state, setState] = useState<Live<T>>({ data: null, error: null, loading: !!fn, at: null });
  const fnRef = useRef(fn);
  fnRef.current = fn;
  useEffect(() => {
    if (!fnRef.current) {
      setState({ data: null, error: null, loading: false, at: null });
      return;
    }
    let alive = true;
    let timer: ReturnType<typeof setTimeout>;
    const run = async () => {
      try {
        const data = await fnRef.current!();
        if (alive) setState({ data, error: null, loading: false, at: Date.now() });
      } catch (e) {
        if (alive) setState((s) => ({ ...s, error: e instanceof Error ? e.message : String(e), loading: false }));
      }
      if (alive) timer = setTimeout(run, document.hidden ? ms * 3 : ms);
    };
    setState((s) => ({ ...s, loading: true }));
    run();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return state;
}

/** Ticks every second. */
export function useNow(ms = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

/** Next time today/tomorrow at "HH:MM" UTC. */
export function nextUtc(hhmm: string, now = Date.now()) {
  const [h, m] = hhmm.split(":").map(Number);
  const d = new Date(now);
  const t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), h, m, 0);
  return t > now ? t : t + 86_400_000;
}

export function hms(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
}

export function ago(t: number, now = Date.now()) {
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

/* ---------- number formatting ---------- */
export const usd = (n: number, max = 2) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: n >= 1000 ? 0 : Math.min(2, max), maximumFractionDigits: n >= 1000 ? 0 : max });

export const usdCompact = (n: number) => {
  if (n >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `$${(n / 1e3).toFixed(1)}k`;
  return `$${n.toFixed(0)}`;
};

export const pct = (n: number) => `${n >= 0 ? "+" : ""}${n.toFixed(2)}%`;

export const qty = (n: number) => {
  if (n === 0) return "0";
  if (n >= 1000) return n.toLocaleString("en-US", { maximumFractionDigits: 0 });
  if (n >= 1) return n.toLocaleString("en-US", { maximumFractionDigits: 3 });
  return n.toLocaleString("en-US", { maximumSignificantDigits: 4 });
};

export const short = (a: string, l = 4, r = 4) => (a.length > l + r + 1 ? `${a.slice(0, l)}…${a.slice(-r)}` : a);
