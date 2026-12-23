import { useEffect, useRef, useState } from "react";
import { seeded, useScene } from "../utils/canvas";
import { isStill } from "../utils/motion";
import { Words, World, project } from "./World";
import "./Devices.css";

// Four devices of one person, each with a cloud of its own files. Everything here is invented.
const NAMES = ["Laptop", "Phone", "Tablet", "PC"];
const PER = 64;
const GROUPS = 14; // files that exist on more than one device
const TINT = ["#7d7bd8", "#9d6fe0", "#6f8fe6", "#b58af0"];
const HOT = "#ff7bd5";

const files = (() => {
  const r = seeded(17);
  return NAMES.map((_, d) =>
    Array.from({ length: PER }, (_, i) => {
      const y = 1 - (2 * (i + 0.5)) / PER;
      const a = i * 2.39996 + d;
      const q = Math.sqrt(1 - y * y);
      const g = i % 4 === 1 && (i >> 2) < GROUPS && ((i >> 2) + d) % 4 !== 3 ? i >> 2 : -1;
      return { x: Math.cos(a) * q, y, z: Math.sin(a) * q, w: 0.8 + r() * 0.5, tint: TINT[(r() * 4) | 0], g, keep: g >= 0 && d === (g % 4 === 3 ? 1 : g % 4 === 1 ? 0 : g % 4), hit: r() < 0.075, k: r() };
    }),
  );
})();
const COPIES = files.flat().filter((f) => f.g >= 0 && !f.keep).length;
const HITS = files.map((d) => d.filter((f) => f.hit).length);

function swarm(ctx, w, h, live) {
  const tall = w < 720;
  const R = tall ? w * 0.19 : Math.min(w * 0.095, h * 0.24);
  const spot = tall
    ? [[w * 0.26, h * 0.25], [w * 0.75, h * 0.25], [w * 0.26, h * 0.7], [w * 0.75, h * 0.7]]
    : [[w * 0.13, h * 0.58], [w * 0.38, h * 0.36], [w * 0.63, h * 0.62], [w * 0.87, h * 0.38]];
  let dup = 0;
  let find = 0;
  const off = [0, 0, 0, 0];
  let packs = [];
  let next = 0;
  let seenMode = null;
  let mt = 0;

  const bend = (a, b, t) => {
    const mx = (spot[a][0] + spot[b][0]) / 2 + (tall ? 0 : (spot[b][1] - spot[a][1]) * 0.25);
    const my = (spot[a][1] + spot[b][1]) / 2 - (tall ? 0 : Math.abs(spot[b][0] - spot[a][0]) * 0.16);
    const u = 1 - t;
    return [u * u * spot[a][0] + 2 * u * t * mx + t * t * spot[b][0], u * u * spot[a][1] + 2 * u * t * my + t * t * spot[b][1]];
  };
  const device = (d, dim) => {
    const [x, y] = spot[d];
    const s = R * 0.86;
    ctx.globalAlpha = dim ? 0.35 : 1;
    ctx.strokeStyle = "#fff";
    ctx.fillStyle = dim ? "#0d0b20" : "#1c1840";
    ctx.lineWidth = Math.max(2, R * 0.03);
    const rr = (cx, cy, a, b, rad) => {
      ctx.beginPath();
      ctx.roundRect(cx - a / 2, cy - b / 2, a, b, rad);
      ctx.fill();
      ctx.stroke();
    };
    if (d === 0) {
      rr(x, y - s * 0.08, s * 1.2, s * 0.76, 6);
      rr(x, y + s * 0.38, s * 1.5, s * 0.1, 4);
    } else if (d === 1) rr(x, y, s * 0.56, s * 1.1, 10);
    else if (d === 2) rr(x, y, s * 0.9, s * 1.15, 9);
    else {
      rr(x, y - s * 0.14, s * 1.4, s * 0.8, 5);
      ctx.beginPath();
      ctx.moveTo(x, y + s * 0.28);
      ctx.lineTo(x, y + s * 0.52);
      ctx.moveTo(x - s * 0.3, y + s * 0.52);
      ctx.lineTo(x + s * 0.3, y + s * 0.52);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  };

  return (t, dt, skip) => {
    if (seenMode !== live.mode + live.at) {
      seenMode = live.mode + live.at;
      mt = 0;
    }
    mt += dt;
    const to = (v, goal, sp) => v + (goal - v) * Math.min(1, dt * sp);
    dup = to(dup, live.mode === "dup" ? 1 : 0, 3);
    find = to(find, live.mode === "find" ? 1 : 0, 6);
    off[1] = to(off[1], live.off ? 1 : 0, 5);
    const merge = live.mode === "dup" ? Math.min(1, Math.max(0, (mt - 1.6) / 1.5)) : 0;
    const ease = merge * merge * (3 - 2 * merge);
    if (skip) return;

    ctx.clearRect(0, 0, w, h);
    // Links: the devices talk to each other directly
    for (let a = 0; a < 4; a++)
      for (let b = a + 1; b < 4; b++) {
        const dead = live.off && (a === 1 || b === 1);
        ctx.strokeStyle = dead ? "#3a3568" : "#7a71c9";
        ctx.lineWidth = 1.6;
        ctx.setLineDash(dead ? [2, 9] : []);
        ctx.beginPath();
        for (let i = 0; i <= 30; i++) ctx.lineTo(...bend(a, b, i / 30));
        ctx.stroke();
      }
    ctx.setLineDash([]);
    if (t > next) {
      next = t + 0.12;
      const a = (Math.random() * 4) | 0;
      const b = (a + 1 + ((Math.random() * 3) | 0)) % 4;
      if (!(live.off && (a === 1 || b === 1))) packs.push({ a, b, t: 0 });
    }
    packs = packs.filter((p) => (p.t += dt * 0.7) < 1);
    ctx.fillStyle = "#fff";
    for (const p of packs) {
      const [x, y] = p.a < p.b ? bend(p.a, p.b, p.t) : bend(p.b, p.a, 1 - p.t);
      ctx.fillRect(x - 2.5, y - 2.5, 5, 5);
    }

    const place = (d, f) => {
      const sp = 0.22 * (1 - off[d]) + 0.02;
      const a = t * sp * (d % 2 ? -1 : 1) + d;
      const x = f.x * Math.cos(a) + f.z * Math.sin(a);
      const z = f.z * Math.cos(a) - f.x * Math.sin(a);
      const pr = 1 + z * 0.24;
      return [spot[d][0] + x * R * 1.32 * pr, spot[d][1] + (f.y * 1.12 + z * 0.1) * R * pr, z];
    };
    const where = files.map((list, d) => list.map((f) => place(d, f)));

    // Copies of the same file find each other
    if (dup > 0.02)
      for (let g = 0; g < GROUPS; g++) {
        const pts = [];
        files.forEach((list, d) => list.forEach((f, i) => f.g === g && pts.push([where[d][i], f, d])));
        const keep = pts.find((p) => p[1].keep) || pts[0];
        ctx.strokeStyle = HOT;
        ctx.globalAlpha = dup * 0.55 * (1 - ease);
        ctx.lineWidth = 1.4;
        for (const p of pts) {
          if (p === keep) continue;
          ctx.beginPath();
          ctx.moveTo(p[0][0], p[0][1]);
          ctx.lineTo(keep[0][0], keep[0][1]);
          ctx.stroke();
          const [ox, oy] = p[0];
          p[0][0] = ox + (keep[0][0] - ox) * ease;
          p[0][1] = oy + (keep[0][1] - oy) * ease;
          p[0][3] = 1 - ease;
        }
        ctx.globalAlpha = 1;
      }

    const draw = (d, front) => {
      files[d].forEach((f, i) => {
        const [x, y, z, gone = 1] = where[d][i];
        if (z > 0 !== front || gone < 0.03) return;
        const depth = 0.55 + (z + 1) * 0.25;
        let s = R * 0.074 * f.w * (0.8 + (z + 1) * 0.2);
        let al = depth;
        let c = f.tint;
        if (f.g >= 0 && dup > 0.02) {
          c = dup > 0.4 ? HOT : c;
          s *= 1 + dup * 0.3 + (f.keep ? ease * 0.5 : 0);
        } else al *= 1 - dup * 0.72;
        if (find > 0.02) {
          if (f.hit) {
            c = "#fff";
            s *= 1 + find * (0.9 + Math.sin(t * 5 + i) * 0.12);
            al = 1;
          } else al *= 1 - find * 0.78;
        }
        ctx.globalAlpha = al * gone;
        if (off[d] > 0.5 && !(find > 0.5 && f.hit)) {
          ctx.strokeStyle = c;
          ctx.lineWidth = 1.2;
          ctx.strokeRect(x - s, y - s * 1.2, s * 2, s * 2.4);
        } else {
          ctx.fillStyle = c;
          ctx.fillRect(x - s, y - s * 1.2, s * 2, s * 2.4);
        }
      });
      ctx.globalAlpha = 1;
    };
    ctx.textAlign = "center";
    for (let d = 0; d < 4; d++) {
      draw(d, false);
      device(d, off[d] > 0.5);
      draw(d, true);
      const ly = spot[d][1] + R * 1.46 + (tall ? 8 : 14);
      ctx.fillStyle = "#fff";
      ctx.font = `700 ${tall ? 16 : 19}px "Bricolage Grotesque", sans-serif`;
      ctx.fillText(NAMES[d], spot[d][0], ly);
      if (d === 3 || (d === 1 && live.off)) {
        ctx.font = `500 ${tall ? 14 : 16}px "Bricolage Grotesque", sans-serif`;
        ctx.fillStyle = "#c9c4f2";
        ctx.fillText(d === 3 ? "runs the AI" : "off, list remembered", spot[d][0], ly + (tall ? 18 : 22));
      }
    }
  };
}

export function DevicesStage() {
  const [mode, setMode] = useState(isStill() ? "find" : "idle");
  const [off, setOff] = useState(false);
  const live = useRef({ mode: "idle", off: false, at: 0 });
  const [touched, setTouched] = useState(false);
  useEffect(() => {
    live.current.mode = mode;
    live.current.off = off;
  }, [mode, off]);
  const ref = useScene((ctx, w, h) => swarm(ctx, w, h, live.current), { stillAt: 4 });
  useEffect(() => {
    if (touched || isStill()) return undefined;
    const t = setTimeout(() => setMode((m) => ({ idle: "dup", dup: "find", find: "idle" })[m]), mode === "idle" ? 4500 : 6500);
    return () => clearTimeout(t);
  }, [mode, touched]);
  const pick = (m) => {
    live.current.at += 1;
    setTouched(true);
    setMode((o) => (o === m ? "idle" : m));
  };
  const total = HITS.reduce((a, b) => a + b);
  const say = {
    idle: off ? "The phone is off. The other devices keep working, and they still remember its list of files." : "Four devices, linked straight to each other over the home network. No internet and no cloud server.",
    dup: `${COPIES} copies found across the devices. You choose which one stays, and the rest free their space.`,
    find: off ? `${total} files match, and ${HITS[1] === 1 ? "one of them is" : `${HITS[1]} of them are`} on a phone that is switched off.` : `${total} files match, wherever they are. Search by name or by meaning.`,
  }[mode];
  return (
    <div className="dv">
      <canvas ref={ref} role="img" aria-label="A laptop, a phone, a tablet and a PC, each inside a slowly turning cloud of its own files, linked to each other." />
      <div className="dv-ctl">
        <p role="status">{say}</p>
        <div role="group" aria-label="Try the assistant">
          <button type="button" aria-pressed={mode === "dup"} onClick={() => pick("dup")}>
            Find copies
          </button>
          <button type="button" aria-pressed={mode === "find"} onClick={() => pick("find")}>
            Search everything
          </button>
          <button type="button" aria-pressed={off} onClick={() => { setTouched(true); setOff((v) => !v); }}>
            {off ? "Turn the phone on" : "Turn the phone off"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Devices() {
  return (
    <World slug="cross-device">
      <Words p={project("cross-device")} inside="Inside the design" />
      <DevicesStage />
    </World>
  );
}
