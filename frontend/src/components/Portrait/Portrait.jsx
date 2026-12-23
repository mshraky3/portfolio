import { useEffect, useRef } from "react";
import map from "../../assets/me/map.webp";
import a560 from "../../assets/me/me-560.avif";
import a820 from "../../assets/me/me-820.avif";
import a1100 from "../../assets/me/me-1100.avif";
import w560 from "../../assets/me/me-560.webp";
import w820 from "../../assets/me/me-820.webp";
import w1100 from "../../assets/me/me-1100.webp";
import { isStill } from "../../utils/motion";
import "./Portrait.css";

const REST = 0.4; // digits cover 40% of the photo, so most of the face stays visible
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// Half photo, half digits. The photo is a plain <img> (fast first paint); the digits
// are drawn once on a canvas over it from a small brightness map, and CSS masks cut
// both along --seam. Moving the seam therefore costs nothing per frame. After that
// only a few digits change at a time.
export default function Portrait({ interactive = true, className = "" }) {
  const box = useRef(null);
  const canvas = useRef(null);

  // ─── The digits ───
  useEffect(() => {
    const cv = canvas.current;
    const host = box.current;
    const ctx = cv.getContext("2d");
    const img = new Image();
    let cells = [];
    let timer = 0;
    let visible = true;
    let cw = 8;
    let ch = 11;

    const paint = (c) => {
      ctx.clearRect(c.x, c.y, cw, ch);
      ctx.fillStyle = c.hot ? `rgba(193,71,233,${0.45 + c.v * 0.55})` : `rgba(242,242,245,${c.v})`;
      ctx.fillText(Math.random() < 0.5 ? "0" : "1", c.x, c.y);
    };

    function draw() {
      const w = host.clientWidth;
      const h = host.clientHeight;
      if (!w || !img.naturalWidth) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = w * dpr;
      cv.height = h * dpr;
      ctx.scale(dpr, dpr);
      cw = clamp(w / 88, 5.4, 8.6);
      ch = cw * 1.36;
      ctx.font = `600 ${cw * 1.62}px "IBM Plex Mono", ui-monospace, monospace`;
      ctx.textBaseline = "top";

      const m = document.createElement("canvas");
      m.width = img.naturalWidth;
      m.height = img.naturalHeight;
      const mx = m.getContext("2d", { willReadFrequently: true });
      mx.drawImage(img, 0, 0);
      const px = mx.getImageData(0, 0, m.width, m.height).data;

      cells = [];
      for (let y = 0; y < h; y += ch)
        for (let x = 0; x < w; x += cw) {
          const i = (Math.min(m.height - 1, Math.floor(((y + ch / 2) / h) * m.height)) * m.width + Math.min(m.width - 1, Math.floor(((x + cw / 2) / w) * m.width))) * 4;
          if (px[i + 3] < 120) continue;
          cells.push({ x, y, v: clamp(0.16 + (px[i] / 255) ** 0.95 * 1.05, 0, 1), hot: Math.random() < 0.035 });
        }
      cells.forEach(paint);
      cv.dataset.ready = "1";
    }

    function tick() {
      if (visible && cells.length) for (let k = 0; k < 90; k++) paint(cells[(Math.random() * cells.length) | 0]);
      timer = window.setTimeout(tick, 90);
    }

    img.src = map;
    const ready = Promise.all([img.decode(), document.fonts?.load('600 12px "IBM Plex Mono"').catch(() => {})]);
    let dead = false;
    ready
      .then(() => {
        if (dead) return;
        draw();
        if (!isStill()) tick();
      })
      .catch(() => {});

    const ro = new ResizeObserver(() => draw());
    ro.observe(host);
    const io = new IntersectionObserver((all) => (visible = all.at(-1).isIntersecting));
    io.observe(host);
    return () => {
      dead = true;
      clearTimeout(timer);
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  // ─── The seam ───
  // Opens as a full photo, sweeps to the middle, then follows the pointer (or a
  // sideways drag on a phone). Scrolling away finishes the change: all digits.
  useEffect(() => {
    const host = box.current;
    if (isStill() || !interactive) {
      host.style.setProperty("--seam", `${REST * 100}%`);
      return undefined;
    }
    const zone = host.closest("[data-seam-zone]") || host;
    let now = 0;
    let want = REST;
    let raf = 0;
    const step = () => {
      const p = clamp(window.scrollY / (window.innerHeight * 0.8), 0, 1);
      const goal = want + (1.06 - want) * p;
      now += (goal - now) * 0.075;
      host.style.setProperty("--seam", `${(now * 100).toFixed(2)}%`);
      raf = Math.abs(goal - now) > 0.0005 ? requestAnimationFrame(step) : 0;
    };
    const go = () => {
      if (!raf) raf = requestAnimationFrame(step);
    };
    const move = (e) => {
      const r = host.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      want = x > -0.05 && x < 1.05 ? clamp(x, 0.08, 0.92) : REST;
      go();
    };
    const leave = () => {
      want = REST;
      go();
    };
    const start = window.setTimeout(go, 350);
    zone.addEventListener("pointermove", move);
    zone.addEventListener("pointerleave", leave);
    zone.addEventListener("pointercancel", leave);
    window.addEventListener("scroll", go, { passive: true });
    return () => {
      clearTimeout(start);
      cancelAnimationFrame(raf);
      zone.removeEventListener("pointermove", move);
      zone.removeEventListener("pointerleave", leave);
      zone.removeEventListener("pointercancel", leave);
      window.removeEventListener("scroll", go);
    };
  }, [interactive]);

  const sizes = "(max-width: 820px) 118vw, 52vw";
  return (
    <div className={`pt ${className}`} ref={box}>
      <picture>
        <source type="image/avif" srcSet={`${a560} 560w, ${a820} 820w, ${a1100} 1100w`} sizes={sizes} />
        <img src={w820} srcSet={`${w560} 560w, ${w820} 820w, ${w1100} 1100w`} sizes={sizes} width="1100" height="1401" alt="Mahmoud Alshraky, half photograph and half drawn in zeros and ones" fetchPriority="high" />
      </picture>
      <canvas ref={canvas} aria-hidden="true" />
      <span className="pt-line" aria-hidden="true" />
    </div>
  );
}
