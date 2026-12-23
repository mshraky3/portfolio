import { useEffect, useRef, useState } from "react";

// Honours the system's "reduce motion" setting. ?motion=1 opts in to full motion for
// the rest of the visit, for people (and checks) whose system has animations off.
const still = (() => {
  if (typeof window === "undefined") return true;
  try {
    if (new URLSearchParams(window.location.search).has("motion")) sessionStorage.setItem("motion", "1");
    if (sessionStorage.getItem("motion")) return false;
  } catch {
    // storage blocked: fall through to the system setting
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
})();
if (typeof document !== "undefined") document.documentElement.classList.toggle("still", still);

export const isStill = () => still;

// True once the element has come into view (stays true), or live with { live: true }.
export function useInView({ live = false, margin = "0px", threshold = 0.25 } = {}) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(
      (all) => {
      const e = all.at(-1); // the latest: several arrive together on a busy phone
        if (live) setSeen(e.isIntersecting);
        else if (e.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { rootMargin: margin, threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [live, margin, threshold]);
  return [ref, seen];
}

// Phones get quicker scenes: people scroll past them faster than on a laptop
export const PHONE = "(max-width: 760px)";

export function useMedia(query) {
  const [on, setOn] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const m = window.matchMedia(query);
    const f = () => setOn(m.matches);
    f();
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, [query]);
  return on;
}

// Counts a printed number up from zero the first time it is seen: "82,000", "25+".
export function useCount(text) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    const m = /[\d,]+/.exec(text);
    if (still || !m) return undefined;
    const end = Number(m[0].replaceAll(",", ""));
    let raf = 0;
    const io = new IntersectionObserver((all) => {
      const e = all.at(-1); // the latest: several arrive together on a busy phone
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const step = (now) => {
        const p = Math.min(1, (now - t0) / 1300);
        el.textContent = text.replace(m[0], Math.round(end * (1 - (1 - p) ** 4)).toLocaleString("en-US"));
        if (p < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }, { threshold: 0.6 });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      el.textContent = text;
    };
  }, [text]);
  return ref;
}
