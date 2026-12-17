import { useEffect, useRef, useState } from "react";

/**
 * Shared IntersectionObserver.
 * Elements without data-live get `.in` once when they enter the viewport.
 * Elements with data-live (fluted glass) toggle `.live` while visible so the
 * animation only runs on screen.
 */
let shared: IntersectionObserver | null = null;
function observer() {
  if (shared || typeof window === "undefined") return shared;
  shared = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const el = entry.target as HTMLElement;
        if (el.dataset.live === undefined) {
          if (entry.isIntersecting) {
            el.classList.add("in");
            shared!.unobserve(el);
          }
        } else {
          el.classList.toggle("live", entry.isIntersecting);
          if (entry.isIntersecting) el.classList.add("in");
        }
      }
    },
    { rootMargin: "0px 0px -10% 0px", threshold: 0.01 },
  );
  return shared;
}

/** Ref that gets `.in` (or `.live`) toggled via the shared observer. */
export function useInViewClass<T extends HTMLElement = HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    const io = observer();
    if (el && io) {
      io.observe(el);
      return () => io.unobserve(el);
    }
  }, []);
  return ref;
}

/** Ref + boolean that flips to true once the element is seen. */
export function useInView<T extends HTMLElement = HTMLElement>(rootMargin = "0px 0px -10% 0px") {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { rootMargin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [rootMargin]);
  return [ref, seen] as const;
}
