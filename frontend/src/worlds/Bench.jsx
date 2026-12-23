import { useEffect, useMemo, useRef, useState } from "react";
import { BENCH } from "../data/content";
import { seeded } from "../utils/canvas";
import { isStill } from "../utils/motion";
import "./Bench.css";

const dots = (n, cols, f) => Array.from({ length: n }, (_, i) => f(i % cols, Math.floor(i / cols), i));

// One small moving picture per build
function Pic({ id }) {
  const rnd = useMemo(() => {
    const r = seeded(id.length * 77 + 5);
    return Array.from({ length: 460 }, r);
  }, [id]);
  const art = {
    tv: (
      <>
        <rect x="24" y="22" width="232" height="142" rx="16" fill="#2c2433" />
        <rect x="40" y="36" width="172" height="114" rx="20" fill="#c147e9" />
        <path className="bn-play" d="M112 70 L152 93 L112 116 Z" fill="#fff" />
        <rect x="54" y="134" width="144" height="5" rx="2.5" fill="#fff" opacity=".45" />
        <rect className="bn-bar" x="54" y="134" width="144" height="5" rx="2.5" fill="#fff" />
        <circle cx="234" cy="60" r="9" fill="#5a4b66" />
        <circle cx="234" cy="88" r="9" fill="#5a4b66" />
        <path d="M80 164 L66 184 M200 164 L214 184" stroke="#2c2433" strokeWidth="8" strokeLinecap="round" />
      </>
    ),
    drop: (
      <>
        <path className="bn-arc" d="M78 96 C110 20 176 20 206 78" fill="none" stroke="#c147e9" strokeWidth="4" strokeDasharray="4 10" />
        <rect x="26" y="96" width="112" height="68" rx="8" fill="#2c2433" />
        <rect x="14" y="164" width="136" height="10" rx="5" fill="#5a4b66" />
        <rect x="184" y="72" width="60" height="108" rx="12" fill="#2c2433" />
        <rect x="191" y="82" width="46" height="84" rx="4" fill="#efe3f6" />
        {[0, 1, 2].map((i) => (
          <rect key={i} className="bn-file" style={{ "--i": i }} x="-11" y="-14" width="22" height="28" rx="3" fill={["#c147e9", "#6a1b9a", "#ff8a3d"][i]} />
        ))}
      </>
    ),
    widget: (
      <>
        <rect x="78" y="8" width="124" height="192" rx="20" fill="#2c2433" />
        <rect x="87" y="18" width="106" height="172" rx="12" fill="#d9c7e6" />
        <g className="bn-w" style={{ "--i": 0 }}>
          <rect x="94" y="28" width="92" height="50" rx="9" fill="#c147e9" />
          <path d="M102 66 L118 52 L132 60 L152 42 L176 50" fill="none" stroke="#fff" strokeWidth="4" strokeLinejoin="round" />
        </g>
        <g className="bn-w" style={{ "--i": 1 }}>
          <rect x="94" y="86" width="42" height="42" rx="9" fill="#fff" />
          <circle cx="115" cy="107" r="11" fill="none" stroke="#6a1b9a" strokeWidth="5" />
        </g>
        <g className="bn-w" style={{ "--i": 2 }}>
          <rect x="144" y="86" width="42" height="42" rx="9" fill="#ff8a3d" />
          <path d="M154 100 H176 M154 109 H170" stroke="#2c2433" strokeWidth="4" strokeLinecap="round" />
        </g>
        <g className="bn-w" style={{ "--i": 3 }}>
          <rect x="94" y="136" width="92" height="42" rx="9" fill="#6a1b9a" />
          <path d="M104 150 H164 M104 162 H144" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
        </g>
      </>
    ),
    map: (
      <>
        <rect x="10" y="14" width="260" height="176" fill="#e6dcec" />
        <path d="M10 60 L120 84 L270 40 M70 14 L104 190 M190 14 L172 120 L270 150 M10 150 L172 120" fill="none" stroke="#fff" strokeWidth="13" />
        <path className="bn-trip" d="M96 146 L88 78 L120 84 L184 62 L176 108" fill="none" stroke="#c147e9" strokeWidth="6" strokeLinejoin="round" />
        {[[96, 146], [214, 58], [226, 138], [44, 58], [176, 108]].map(([x, y], i) => (
          <g key={x} className="bn-pin" style={{ "--i": i }}>
            <path d={`M${x} ${y} c-20 -22 -14 -38 0 -38 c14 0 20 16 0 38 Z`} fill={i === 4 ? "#c147e9" : "#2c2433"} />
            <circle cx={x} cy={y - 24} r="5" fill="#fff" />
          </g>
        ))}
      </>
    ),
    list: dots(145, 15, (x, y, i) => <rect key={i} className={rnd[i + 300] < 0.12 ? "bn-dot" : undefined} style={{ "--d": `${(rnd[i] * 5).toFixed(2)}s` }} x={16 + x * 17} y={20 + y * 17} width="12" height="12" rx="2" fill={rnd[i + 150] < 0.2 ? "#c147e9" : rnd[i + 150] < 0.55 ? "#6a1b9a" : "#2c2433"} />),
    qr: dots(289, 17, (x, y, i) => {
      const heart = ((x - 8) / 5.2) ** 2 + ((y - 8) / 5 - Math.sqrt(Math.abs((x - 8) / 5.2)) * 0.75 + 0.3) ** 2 < 0.95;
      const eye = [[0, 0], [12, 0], [0, 12]].find(([a, b]) => x >= a && x < a + 5 && y >= b && y < b + 5);
      const on = eye ? !((x - eye[0]) % 4 && (y - eye[1]) % 4) || (x - eye[0] === 2 && y - eye[1] === 2) : rnd[i] < 0.52;
      return on ? <rect key={i} className={!eye && rnd[i + 160] < 0.08 ? "bn-dot" : undefined} style={{ "--d": `${(rnd[i] * 6).toFixed(2)}s` }} x={48 + x * 10.8} y={12 + y * 10.8} width="10.9" height="10.9" fill={heart && !eye ? "#c147e9" : "#2c2433"} /> : null;
    }),
  }[id];
  return (
    <svg viewBox="0 0 280 204" aria-hidden="true">
      {art}
    </svg>
  );
}

function Item({ b, copy }) {
  return (
    <li className="bn-item" aria-hidden={copy || undefined}>
      <div>
        <Pic id={b.id} />
        <h3>{b.name}</h3>
        <p>{b.text}</p>
        <small>{b.note}</small>
      </div>
    </li>
  );
}

// Smaller builds hang from a rail that keeps moving. It is a normal scroller: drag it,
// swipe it, or stop it. The faster it goes, the more they swing.
export default function Bench() {
  const rail = useRef(null);
  const [stop, setStop] = useState(isStill());
  useEffect(() => {
    const el = rail.current;
    if (isStill()) return undefined;
    let raf = 0;
    let on = false;
    let hold = false;
    let last = performance.now();
    let pos = el.scrollLeft;
    let was = pos;
    let swing = 0;
    let shown = 0;
    const cards = [...el.querySelectorAll(".bn-item > div")];
    let v = 0;
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (Math.abs(el.scrollLeft - pos) > 2) pos = el.scrollLeft;
      if (!stop && !hold) {
        pos += dt * 46;
        el.scrollLeft = pos;
      }
      const half = el.scrollWidth / 2;
      if (pos >= half) {
        pos -= half;
        was -= half;
        el.scrollLeft = pos;
      }
      const speed = Math.max(-1400, Math.min(1400, (pos - was) / (dt || 0.016)));
      was = pos;
      // a pendulum pushed by the rail
      v += (-swing * 42 - v * 3.2 - speed * 0.05) * dt;
      swing += v * dt * 6;
      const angle = Math.round(Math.max(-13, Math.min(13, swing)) * 10) / 10;
      if (angle !== shown) {
        shown = angle;
        for (const c of cards) c.style.transform = `rotate(${angle}deg)`;
      }
    };
    const grab = () => (hold = true);
    const free = () => (hold = false);
    const io = new IntersectionObserver((all) => {
      const e = all.at(-1); // the latest: several arrive together on a busy phone
      if (e.isIntersecting === on) return;
      on = e.isIntersecting;
      last = performance.now();
      if (on) raf = requestAnimationFrame(loop);
      else cancelAnimationFrame(raf);
    });
    io.observe(el);
    // Only the pictures on screen move
    const pics = new IntersectionObserver((all) => all.forEach((e) => e.target.toggleAttribute("data-run", e.isIntersecting)));
    cards.forEach((c) => pics.observe(c));
    el.addEventListener("pointerenter", grab);
    el.addEventListener("pointerleave", free);
    el.addEventListener("touchend", free);
    el.addEventListener("focus", grab);
    el.addEventListener("blur", free);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      pics.disconnect();
      el.removeEventListener("pointerenter", grab);
      el.removeEventListener("pointerleave", free);
      el.removeEventListener("touchend", free);
      el.removeEventListener("focus", grab);
      el.removeEventListener("blur", free);
    };
  }, [stop]);
  return (
    <section className="bn" id="workbench" aria-labelledby="bn-title">
      <div className="w-in bn-head">
        <h2 id="bn-title">And smaller things, built because someone needed them</h2>
        {isStill() ? null : (
          <button type="button" className="bn-stop" aria-pressed={stop} onClick={() => setStop((s) => !s)}>
            {stop ? "Start the rail" : "Stop the rail"}
          </button>
        )}
      </div>
      <div className="bn-track">
        <ul className="bn-rail" ref={rail} tabIndex={0} aria-label="Smaller builds, scroll sideways">
        {BENCH.map((b) => (
          <Item key={b.id} b={b} />
        ))}
        {isStill() ? null : BENCH.map((b) => <Item key={`${b.id}2`} b={b} copy />)}
        </ul>
      </div>
    </section>
  );
}
