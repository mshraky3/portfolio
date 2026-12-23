import { useEffect, useRef } from "react";
import { isStill } from "../../utils/motion";
import { seeded } from "../../utils/canvas";
import "./Edge.css";

// Where one section turns into the next, the border breaks up into 0s and 1s.
// It follows the scroll, so the visitor is the one moving it.
export default function Edge({ from, to, hot = "#c147e9" }) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current;
    const ctx = cv.getContext("2d");
    let cells = [];
    let s = 18;
    let raf = 0;
    let near = false;
    let drawn = -1;

    const paint = () => {
      raf = 0;
      const r = cv.getBoundingClientRect();
      const p = isStill() ? 0.5 : Math.min(1, Math.max(0, 1 - (r.top + r.height / 2) / window.innerHeight));
      const at = 0.12 + p * 0.76;
      if (Math.abs(at - drawn) < 0.004) return;
      drawn = at;
      ctx.fillStyle = from;
      ctx.fillRect(0, 0, r.width, r.height);
      for (const c of cells) {
        const k = at - c.t;
        if (k > 0) {
          ctx.fillStyle = to;
          ctx.fillRect(c.x - 0.5, c.y - 0.5, s + 1, s + 1);
          if (k < 0.07) {
            ctx.fillStyle = c.hot ? hot : from;
            ctx.fillText(c.d, c.x + s / 2, c.y + s / 2 + 1);
          }
        } else if (k > -0.13) {
          ctx.fillStyle = c.hot ? hot : to;
          ctx.fillText(c.d, c.x + s / 2, c.y + s / 2 + 1);
        }
      }
    };
    const size = () => {
      const w = cv.clientWidth;
      const h = cv.clientHeight;
      if (!w) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = w * dpr;
      cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const rows = w < 760 ? 6 : 8;
      s = h / rows;
      ctx.font = `600 ${s * 0.86}px "IBM Plex Mono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const rnd = seeded(7 + from.length * 31 + to.charCodeAt(2));
      cells = [];
      for (let y = 0; y < rows; y++) for (let x = 0; x * s < w; x++) cells.push({ x: x * s, y: y * s, t: (1 - (y + 0.5) / rows) * 0.62 + rnd() * 0.38, d: rnd() < 0.5 ? "0" : "1", hot: rnd() < 0.09 });
      drawn = -1;
      paint();
    };
    const go = () => {
      if (near && !raf) raf = requestAnimationFrame(paint);
    };
    const ro = new ResizeObserver(size);
    ro.observe(cv);
    const io = new IntersectionObserver((all) => {
      const e = all.at(-1); // the latest: several arrive together on a busy phone
      near = e.isIntersecting;
      go();
    });
    io.observe(cv);
    window.addEventListener("scroll", go, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("scroll", go);
    };
  }, [from, to, hot]);
  return <canvas className="edge" ref={ref} aria-hidden="true" style={{ background: from }} />;
}
