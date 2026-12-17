import { createElement, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "../lib/cn";
import { useInView, useInViewClass } from "../lib/inview";
import { CONFIG } from "../config";

type Vars = CSSProperties & Record<`--${string}`, string | number>;

/** Dotted page background + bordered center frame (max 1200px). */
export function Frame({ children }: { children: ReactNode }) {
  return (
    <div className="dots min-h-screen overflow-x-clip">
      <div className="frame relative mx-3 border-x border-line bg-background md:mx-[88px]">
        <div className="relative mx-auto max-w-[1200px] border-line md:border-x">{children}</div>
      </div>
    </div>
  );
}

export function Cross({ className, style }: { className?: string; style?: CSSProperties }) {
  return <span aria-hidden className={cn("cross", className)} style={style} />;
}

/** Horizontal grid rule that draws in, with "+" crosses at the given % marks. */
export function Rule({ className, marks = [], full = false }: { className?: string; marks?: number[]; full?: boolean }) {
  const ref = useInViewClass<HTMLDivElement>();
  return (
    <div ref={ref} aria-hidden className={cn("rule relative z-20 h-px w-full", className)}>
      <span className={cn("rule-line absolute inset-y-0 bg-line", full ? "rule-full" : "inset-x-0")} />
      <Cross className="left-0 top-0" />
      <Cross className="left-full top-0" />
      {full && <Cross className="cross-out-l top-0 hidden md:block" />}
      {full && <Cross className="cross-out-r top-0 hidden md:block" />}
      {marks.map((m) => (
        <Cross key={m} className="top-0 hidden md:block" style={{ left: `${m}%` }} />
      ))}
    </div>
  );
}

type RevealProps = {
  as?: string;
  kind?: "up" | "left" | "right" | "scale" | "clip";
  delay?: number;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
  [key: string]: unknown;
};

/** Reveal-on-scroll wrapper (.rv + .rv-kind → .in). */
export function Reveal({ as = "div", kind = "up", delay = 0, className, style, children, ...rest }: RevealProps) {
  const [ref, seen] = useInView<HTMLElement>();
  return createElement(
    as,
    { ref, className: cn("rv", `rv-${kind}`, seen && "in", className), style: { ...style, "--d": `${delay}s` } as Vars, ...rest },
    children,
  );
}

/** Headline that animates word by word. */
export function Words({ text, className, as = "h2", delay = 0 }: { text: string; className?: string; as?: string; delay?: number }) {
  const ref = useInViewClass<HTMLElement>();
  const words = text.split(" ");
  const nodes = words
    .map((w, i) => (
      <span key={i} aria-hidden className="word" style={{ "--i": i } as Vars}>
        <span>{w}</span>
      </span>
    ))
    .flatMap((n, i) => (i < words.length - 1 ? [n, " "] : [n]));
  return createElement(as, { ref, className: cn("words", className), "aria-label": text, style: { "--d": `${delay}s` } as Vars }, nodes);
}

export function SectionHead({ eyebrow, title, lede, className }: { eyebrow: string; title: string; lede?: ReactNode; className?: string }) {
  return (
    <div className={cn("mx-auto flex max-w-[640px] flex-col items-center px-6 text-center", className)}>
      <Reveal kind="up">
        <p className="eyebrow">// {eyebrow}</p>
      </Reveal>
      <Words text={title} delay={0.05} className="h-display mt-5 text-balance text-[32px] leading-[1.15] text-ink md:text-[40px]" />
      {lede && (
        <Reveal kind="up" delay={0.25}>
          <p className="mt-4 text-pretty text-[16px] leading-6 text-soft">{lede}</p>
        </Reveal>
      )}
    </div>
  );
}

/** HOLDINGS mark: an H whose crossbar steps up, a holding that climbs. */
export function LogoMark({ className, fill = "currentColor" }: { className?: string; fill?: string }) {
  return (
    <svg viewBox="0 0 40 36" className={className} aria-hidden fill={fill}>
      <rect x="0.5" y="10" width="8.5" height="26" rx="1.4" />
      <rect x="31" y="0" width="8.5" height="36" rx="1.4" />
      <path d="M9 19.5h9V11h13v6.5h-8.5V26H9z" />
    </svg>
  );
}

/** Mark + wordmark. */
export function Logo({ className, tone = "black" }: { className?: string; tone?: "black" | "white" }) {
  return (
    <span role="img" aria-label={CONFIG.name} className={cn("block h-[19px] w-fit overflow-visible whitespace-nowrap", tone === "white" ? "text-white" : "text-ink", className)}>
      <span className="flex h-full items-end gap-[7px]">
        <LogoMark className="h-full w-auto shrink-0" />
        <span className="font-display text-[22px] font-semibold leading-[17px] tracking-[-0.015em]">{CONFIG.name}</span>
      </span>
    </span>
  );
}

/** Animated fluted-glass ribs. */
export function Fluted({ tone = "hero", ribs = 22, className }: { tone?: "hero" | "dark" | "cta" | "foot"; ribs?: number; className?: string }) {
  const ref = useInViewClass<HTMLDivElement>();
  return (
    <div ref={ref} data-live aria-hidden className={cn("fluted absolute inset-0", `fluted-${tone}`, className)} style={{ "--n": ribs } as Vars}>
      {Array.from({ length: ribs }, (_, i) => (
        <span key={i} style={{ "--i": i } as Vars} />
      ))}
    </div>
  );
}

/** Count-up number, eased (1 - (1-t)^4) over 1.4s when visible. */
export function Counter({ to, format }: { to: number; format: (n: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [val, setVal] = useState(to);
  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setVal(0);
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / 1400);
        setVal(Math.round(to * (1 - (1 - t) ** 4)));
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    io.observe(el);
    return () => io.disconnect();
  }, [to]);
  return (
    <span ref={ref} className="tabular-nums">
      {format(val)}
    </span>
  );
}
