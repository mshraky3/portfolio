import { useEffect, useRef } from "react";
import { isStill } from "./motion";

// A canvas that sizes itself, runs only while it is on screen, and draws a single
// finished frame when motion is off. `setup(ctx, w, h)` returns `frame(seconds, dt)`.
export function useScene(setup, { stillAt = 6, maxDpr = 2 } = {}) {
  const ref = useRef(null);
  const make = useRef(setup);
  useEffect(() => {
    make.current = setup;
  });
  useEffect(() => {
    const cv = ref.current;
    const ctx = cv.getContext("2d");
    const small = window.matchMedia("(max-width: 760px)").matches;
    const gap = small ? 30 : 0; // phones: about 30 frames a second is enough, and kinder to the battery
    let frame = null;
    let raf = 0;
    let on = false;
    let clock = 0;
    let last = 0;
    const size = () => {
      const w = cv.clientWidth;
      const h = cv.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(maxDpr, window.devicePixelRatio || 1);
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      frame = make.current(ctx, w, h, dpr);
      if (isStill()) for (let t = 0; t <= stillAt; t += 0.05) frame(t, 0.05, t + 0.05 <= stillAt);
      else frame(clock, 0);
    };
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      if (now - last < gap) return;
      const dt = Math.min(0.12, (now - last) / 1000);
      last = now;
      clock += dt;
      frame?.(clock, dt);
    };
    const run = (go) => {
      if (go === on || isStill()) return;
      on = go;
      if (on) {
        last = performance.now();
        raf = requestAnimationFrame(loop);
      } else cancelAnimationFrame(raf);
    };
    const ro = new ResizeObserver(size);
    ro.observe(cv);
    const io = new IntersectionObserver((all) => run(all.at(-1).isIntersecting), { rootMargin: "80px" });
    io.observe(cv);
    return () => {
      run(false);
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, [stillAt, maxDpr]);
  return ref;
}

// The same "random" numbers on every visit.
export function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}
