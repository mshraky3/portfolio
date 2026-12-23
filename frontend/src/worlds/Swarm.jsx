import { useEffect, useMemo, useRef, useState } from "react";
import { PHONE, isStill, useMedia } from "../utils/motion";
import { seeded, useScene } from "../utils/canvas";
import "./Swarm.css";

// One dot for every question in the bank. The same dots rebuild themselves into each
// part of the platform. Counts were read from the live database on 23 Dec 2026.
const EXAMS = [
  { id: "SMLE", who: "Doctors", q: 9981, lessons: 129, people: 336 },
  { id: "SDLE", who: "Dentists", q: 4014, lessons: 118, people: 41 },
  { id: "SNLE", who: "Nurses", q: 2841, lessons: 86, people: 182 },
  { id: "SRTLE", who: "Radiology", q: 840, lessons: 0, people: 0 },
  { id: "SPHLE", who: "Public health", q: 835, lessons: 31, people: 1 },
];
const COLOR = ["#17101d", "#c147e9", "#7a16a0", "#f07a2b", "#8d7aa3"];
const VIDEOS = 57;
const sum = (k) => EXAMS.reduce((a, e) => a + e[k], 0);
const LESSONS = sum("lessons");
const PEOPLE = sum("people");
const which = (k) => EXAMS.flatMap((e, i) => Array(e[k]).fill(i));

const VIEWS = [
  ["bank", "Questions", (n) => [`${n} questions`, "Every dot is one question in the bank, coloured by its exam."]],
  ["exams", "5 exams", () => ["Five licensing exams", "Doctors, dentists, nurses, radiology and public health. Each has a question bank of its own, and a student sees only the exam they are sitting."]],
  ["lessons", "Lessons", () => [`${LESSONS} lessons`, "A study path for four of the exams, in the order to study it, with diagrams and practice questions on the way."]],
  ["videos", "Videos", () => [`${VIDEOS} video lessons made`, "Three to five minutes each, with voice, animation and exam questions. 214 more are written, and they join the site next."]],
  ["people", "Students", () => [`${PEOPLE} accounts`, "Every figure is one account, coloured by the exam it studies for: 336 doctors, 182 nurses, 41 dentists and 1 in public health."]],
  ["doors", "Apps", () => ["One account, three doors", "The website, an Android app in closed testing, and a Telegram bot, all on one API."]],
];

function shapes(w, h, N, text) {
  const tall = w < 720;
  const rnd = seeded(5);
  const make = () => ({ x: new Float32Array(N), y: new Float32Array(N), c: new Uint8Array(N), size: 2 });
  // Fill whatever is painted on a hidden canvas with exactly N dots, left to right
  const fromPaint = (paint, color) => {
    const v = make();
    const cv = document.createElement("canvas");
    const k = tall ? 2 : 1;
    cv.width = w * k;
    cv.height = h * k;
    const g = cv.getContext("2d", { willReadFrequently: true });
    g.scale(k, k);
    paint(g);
    const px = g.getImageData(0, 0, cv.width, cv.height).data;
    let area = 0;
    for (let i = 3; i < px.length; i += 4) if (px[i] > 120) area++;
    let step = Math.sqrt(area / N);
    let pts = [];
    for (let tries = 0; tries < 8; tries++) {
      pts = [];
      for (let x = step / 2; x < cv.width; x += step) for (let y = step / 2; y < cv.height; y += step) {
        const i = ((y | 0) * cv.width + (x | 0)) * 4;
        if (px[i + 3] > 120) pts.push([x / k, y / k, px[i]]);
      }
      if (pts.length >= N) break;
      step *= 0.99;
    }
    for (let i = 0; i < N; i++) {
      const p = pts[Math.floor((i * pts.length) / N)] || [w / 2, h / 2, 0];
      v.x[i] = p[0];
      v.y[i] = p[1];
      v.c[i] = color(p, i);
    }
    v.size = (step / k) * 0.78;
    return v;
  };
  const byExam = (() => {
    const out = new Uint8Array(N);
    let i = 0;
    EXAMS.forEach((e, c) => {
      for (let k = 0; k < e.q && i < N; k++) out[i++] = c;
    });
    while (i < N) out[i++] = 0;
    return out;
  })();
  const font = (s, wt = 800) => `${wt} ${s}px "Bricolage Grotesque", sans-serif`;

  const bank = fromPaint((g) => {
    let s = h * 0.95;
    g.font = font(s);
    s *= Math.min(1, (w * (tall ? 0.94 : 0.9)) / g.measureText(text).width);
    g.font = font(s);
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, w / 2, h / 2 + s * 0.05);
  }, (_, i) => byExam[i]);

  // Five discs, the area of each is its share of the bank
  const R = EXAMS.map((e) => Math.sqrt(e.q));
  const exams = make();
  const gap = tall ? 26 : 40;
  const c = tall ? Math.min((w - 40 - gap) / (2 * (R[0] + R[1])), (h - 120) / (2 * (R[0] + R[2]))) : Math.min((w * 0.88 - gap * 4) / (2 * R.reduce((a, b) => a + b)), (h - 70) / (2 * R[0]));
  const spots = [];
  if (tall) {
    const y1 = R[0] * c + 6;
    const y2 = y1 + R[0] * c + 50 + R[2] * c;
    spots.push([20 + R[0] * c, y1], [w - 20 - R[1] * c, y1], [20 + R[2] * c, y2], [w * 0.58, y2], [w - 24 - R[4] * c, y2]);
  } else {
    let x = (w - 2 * c * R.reduce((a, b) => a + b) - gap * 4) / 2;
    R.forEach((r) => {
      spots.push([x + r * c, h / 2 - 18]);
      x += 2 * r * c + gap;
    });
  }
  let at = 0;
  const centre = new Uint8Array(N);
  EXAMS.forEach((e, k) => {
    for (let n = 0; n < e.q && at < N; n++, at++) {
      const a = n * 2.399963;
      const r = c * Math.sqrt(n + 0.5);
      exams.x[at] = spots[k][0] + Math.cos(a) * r;
      exams.y[at] = spots[k][1] + Math.sin(a) * r;
      exams.c[at] = k;
      centre[at] = k;
    }
  });
  for (; at < N; at++) {
    exams.x[at] = spots[0][0];
    exams.y[at] = spots[0][1];
  }
  exams.size = c * 1.35;

  // A grid of small pictures, each made of `cells`
  const tiles = (count, cols, aspect, cells, gw, gh, color) => {
    const v = make();
    const rows = Math.ceil(count / cols);
    const W = w * (tall ? 0.93 : 0.88);
    const cell = Math.min(W / cols, ((h - 10) / rows) * aspect);
    const cellH = cell / aspect;
    const s = Math.min((cell * 0.8) / gw, (cellH * 0.8) / gh);
    const x0 = (w - cell * cols) / 2 + (cell - s * gw) / 2;
    const y0 = (h - cellH * rows) / 2 + (cellH - s * gh) / 2;
    for (let i = 0; i < N; i++) {
      const t = Math.floor((i * count) / N);
      const n = i - Math.ceil((t * N) / count);
      const p = cells[n % cells.length];
      v.x[i] = x0 + (t % cols) * cell + (p[0] + 0.5) * s;
      v.y[i] = y0 + Math.floor(t / cols) * cellH + (p[1] + 0.5) * s;
      v.c[i] = color(t, p);
    }
    v.size = s * 0.82;
    return v;
  };
  const grid = (gw, gh, ok) => {
    const out = [];
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) if (ok(x, y)) out.push([x, y]);
    return out;
  };
  const lessonOf = which("lessons");
  const lessons = tiles(LESSONS, tall ? 20 : 28, 0.8, grid(7, 9, (x, y) => !(y === 2 && x > 0 && x < 6) && !(y === 4 && x > 0 && x < 6) && !(y === 6 && x > 0 && x < 4)), 7, 9, (t) => lessonOf[t]);
  const videos = tiles(VIDEOS, tall ? 6 : 12, 1.55, [...grid(23, 14, (x, y) => !(x > 8 && x < 16 && Math.abs(y - 6.5) < (16 - x) * 0.55)), ...grid(23, 1, () => true).map(([x]) => [x, 15.2])], 23, 16, (t, p) => (p[1] > 15 ? (p[0] < 3 + ((t * 7) % 19) ? 1 : 4) : 2));
  const peopleOf = which("people");
  const people = tiles(PEOPLE, tall ? 27 : 40, 0.86, grid(7, 8, (x, y) => (y < 4 ? (x - 3) ** 2 + (y - 1.5) ** 2 < 6.4 : y === 5 ? x > 0 && x < 6 : y > 5)), 7, 8, (t) => peopleOf[t]);
  const doors = fromPaint((g) => {
    const rr = (x, y, a, b, r, col) => {
      g.fillStyle = col;
      g.beginPath();
      g.roundRect(x, y, a, b, r);
      g.fill();
    };
    const cut = (x, y, a, b, r) => {
      g.globalCompositeOperation = "destination-out";
      rr(x, y, a, b, r, "#000");
      g.globalCompositeOperation = "source-over";
    };
    // red channel picks the colour
    const H = tall ? h * 0.46 : h * 0.84;
    const bw = tall ? w * 0.88 : Math.min(w * 0.4, H * 1.4);
    const bx = tall ? w * 0.06 : w * 0.08;
    const by = tall ? 4 : (h - H) / 2;
    rr(bx, by, bw, H, 16, "rgb(0,0,0)");
    cut(bx + 14, by + 34, bw - 28, H - 48, 6);
    rr(bx + 34, by + 56, bw * 0.4, H * 0.16, 6, "rgb(1,0,0)");
    for (let i = 0; i < 4; i++) rr(bx + 34, by + 56 + H * 0.24 + i * H * 0.13, bw - 68 - (i % 3) * 40, H * 0.07, 5, i === 1 ? "rgb(1,0,0)" : "rgb(4,0,0)");
    const pH = tall ? h * 0.46 : H;
    const pw = pH * 0.5;
    const px0 = tall ? w * 0.14 : bx + bw + w * 0.06;
    const py = tall ? h - pH - 2 : by;
    rr(px0, py, pw, pH, 26, "rgb(2,0,0)");
    cut(px0 + 11, py + 24, pw - 22, pH - 48, 8);
    rr(px0 + 24, py + 40, pw - 48, pH * 0.2, 8, "rgb(1,0,0)");
    for (let i = 0; i < 3; i++) rr(px0 + 24, py + 40 + pH * (0.27 + i * 0.16), pw - 48, pH * 0.1, 8, "rgb(4,0,0)");
    const s = tall ? pH * 0.72 : Math.min(H * 0.62, w * 0.17);
    const sx = tall ? w * 0.52 : px0 + pw + w * 0.05;
    const sy = tall ? py + pH * 0.14 : (h - s) / 2;
    g.fillStyle = "rgb(3,0,0)";
    g.beginPath();
    g.moveTo(sx, sy + s * 0.5);
    g.lineTo(sx + s, sy + s * 0.08);
    g.lineTo(sx + s * 0.83, sy + s * 0.9);
    g.lineTo(sx + s * 0.52, sy + s * 0.69);
    g.lineTo(sx + s * 0.37, sy + s * 0.86);
    g.lineTo(sx + s * 0.32, sy + s * 0.61);
    g.closePath();
    g.fill();
    g.globalCompositeOperation = "destination-out";
    g.lineWidth = s * 0.035;
    g.beginPath();
    g.moveTo(sx + s * 0.32, sy + s * 0.61);
    g.lineTo(sx + s * 0.8, sy + s * 0.25);
    g.lineTo(sx + s * 0.42, sy + s * 0.65);
    g.stroke();
    g.globalCompositeOperation = "source-over";
  }, (p) => Math.min(4, p[2]));

  const labels = EXAMS.map((e, k) => ({ x: spots[k][0], y: spots[k][1] + R[k] * c + 24, a: e.id, b: tall ? "" : `${e.who}, ${e.q.toLocaleString("en-US")}` }));
  const delay = Float32Array.from({ length: N }, () => rnd());
  return { bank, exams, lessons, videos, people, doors, spots, centre, labels, delay, tall };
}

// The colours as one number per pixel (alpha, blue, green, red)
const INK = COLOR.map((c) => (255 << 24 | parseInt(c.slice(5, 7), 16) << 16 | parseInt(c.slice(3, 5), 16) << 8 | parseInt(c.slice(1, 3), 16)) >>> 0);

function swarm(ctx, w, h, dpr, live, quick) {
  const N = live.total;
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const img = ctx.createImageData(W, H);
  const px = new Uint32Array(img.data.buffer);
  const S = shapes(w, h, N, N.toLocaleString("en-US"));
  const x = Float32Array.from(S.bank.x);
  const y = Float32Array.from(S.bank.y);
  const fx = new Float32Array(N);
  const fy = new Float32Array(N);
  const c = new Uint8Array(N);
  const fc = new Uint8Array(N);
  const TIME = quick ? 0.8 : 1.4;
  let view = null;
  let mt = TIME;
  let size = S.bank.size;
  // start as noise and condense
  for (let i = 0; i < N; i++) {
    x[i] = S.delay[i] * w;
    y[i] = ((i * 0.61803) % 1) * h;
    c[i] = S.bank.c[i];
  }
  // 18,639 squares: written straight into pixels, which costs the same few milliseconds
  // on a phone as on a desktop. `only` draws just the dots the wave is touching.
  const paint = (lit, only) => {
    for (let i = 0; i < N; i++) {
      const near = Math.abs(x[i] + y[i] * 0.3 - lit);
      if (only && near >= 46) continue;
      const s = near < 46 ? size * (1 + (1 - near / 46) * 0.75) : size;
      const n = Math.max(1, Math.round(s * dpr));
      const x0 = Math.round((x[i] - s / 2) * dpr);
      const y0 = Math.round((y[i] - s / 2) * dpr);
      if (x0 < 0 || y0 < 0 || x0 + n > W || y0 + n > H) continue;
      const col = INK[c[i]];
      for (let r = 0, o = y0 * W + x0; r < n; r++, o += W) for (let q = 0; q < n; q++) px[o + q] = col;
    }
  };
  let base = null; // the settled picture, kept so that only the passing wave is redrawn
  let clean = false;
  return (t, dt, skip) => {
    if (view !== live.view) {
      view = live.view;
      fx.set(x);
      fy.set(y);
      fc.set(c);
      mt = 0;
    }
    mt += dt;
    if (skip) return;
    const v = S[view];
    const done = mt > TIME * 1.6;
    size += (v.size - size) * Math.min(1, dt * 5);
    const turn = view === "exams" ? t * 0.14 : 0;
    const P = live.at;
    const settled = done && !P && !turn && Math.abs(size - v.size) < 0.01;
    if (!settled) base = null;
    const wave = ((t * 0.22) % 1.5) * w * 1.1 - w * 0.1;
    const cs = S.spots.map((_, k) => [Math.cos(turn * (k % 2 ? -1 : 1) * (1 + k * 0.4)), Math.sin(turn * (k % 2 ? -1 : 1) * (1 + k * 0.4))]);
    const reach = S.tall ? 46 : 78;
    if (!base) for (let i = 0; i < N; i++) {
      let tx = v.x[i];
      let ty = v.y[i];
      if (turn) {
        const k = S.centre[i];
        const [ox, oy] = S.spots[k];
        const [co, si] = cs[k];
        const dx = tx - ox;
        const dy = ty - oy;
        tx = ox + dx * co - dy * si;
        ty = oy + dx * si + dy * co;
      }
      if (!done) {
        let p = (mt - S.delay[i] * TIME * 0.35) / (TIME * 1.05);
        p = p <= 0 ? 0 : p >= 1 ? 1 : p;
        const e = p < 0.5 ? 4 * p * p * p : 1 - (2 - 2 * p) ** 3 / 2;
        const bow = Math.sin(p * Math.PI) * (S.delay[i] - 0.5);
        const dx = tx - fx[i];
        const dy = ty - fy[i];
        tx = fx[i] + dx * e - dy * bow * 0.7;
        ty = fy[i] + dy * e + dx * bow * 0.35;
        c[i] = p > 0.5 ? v.c[i] : fc[i];
      } else c[i] = v.c[i];
      if (P) {
        const dx = tx - P[0];
        const dy = ty - P[1];
        const q = dx * dx + dy * dy;
        if (q < reach * reach) {
          const m = Math.sqrt(q) || 1;
          const f = (1 - m / reach) ** 2 * reach * 0.62;
          tx += (dx / m) * f;
          ty += (dy / m) * f;
        }
      }
      x[i] = tx;
      y[i] = ty;
    }
    const lit = view === "exams" ? -1e4 : wave;
    const hit = lit > -46 && lit < w + h * 0.3 + 46;
    if (base) {
      if (!hit && clean) return;
      px.set(base);
    } else px.fill(0);
    const first = settled && !base;
    if (first && hit) paint(-1e4, false);
    if (first) base = hit ? px.slice() : null;
    if (!base || hit) paint(lit, Boolean(base));
    if (first && !hit) base = px.slice();
    clean = !hit;
    ctx.putImageData(img, 0, 0);
    if (view === "exams" && mt > TIME * 0.8) {
      ctx.globalAlpha = Math.min(1, (mt - TIME * 0.8) * 2);
      ctx.textAlign = "center";
      for (const l of S.labels) {
        ctx.fillStyle = "#17101d";
        ctx.font = `800 ${S.tall ? 17 : 21}px "Bricolage Grotesque", sans-serif`;
        ctx.fillText(l.a, l.x, l.y);
        ctx.fillStyle = "#54475f";
        ctx.font = `500 15px "Bricolage Grotesque", sans-serif`;
        ctx.fillText(l.b, l.x, l.y + 21);
      }
      ctx.globalAlpha = 1;
    }
  };
}

export default function Swarm({ total }) {
  const [i, setI] = useState(0);
  const [mine, setMine] = useState(false);
  const live = useMemo(() => ({ view: "bank", total, at: null }), [total]);
  const [id, , say] = VIEWS[i];
  useEffect(() => {
    live.view = id;
  }, [live, id]);
  const phone = useMedia(PHONE);
  const box = useRef(null);
  const [near, setNear] = useState(false);
  const ref = useScene((ctx, w, h, dpr) => swarm(ctx, w, h, dpr, live, phone), { stillAt: 4, maxDpr: 2 });
  useEffect(() => {
    const io = new IntersectionObserver((all) => setNear(all.at(-1).isIntersecting), { threshold: phone ? 0.25 : 0.4 });
    io.observe(box.current);
    return () => io.disconnect();
  }, [phone]);
  useEffect(() => {
    if (mine || !near || isStill()) return undefined;
    const t = setTimeout(() => setI((v) => (v + 1) % VIEWS.length), phone ? (i ? 2500 : 1700) : i ? 5200 : 4200);
    return () => clearTimeout(t);
  }, [i, mine, near, phone]);
  const move = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    live.at = [e.clientX - r.left, e.clientY - r.top];
  };
  const [head, text] = say(total.toLocaleString("en-US"));
  return (
    <div className="sw" ref={box} data-auto={(near && !mine) || undefined}>
      <canvas ref={ref} key={`${total}${isStill() ? id : ""}`} role="img" aria-label={`${total.toLocaleString("en-US")} dots, one per question, drawing: ${head}`} onPointerMove={move} onPointerLeave={() => (live.at = null)} onPointerCancel={() => (live.at = null)} />
      <div className="sw-low">
        <div className="sw-tabs" role="group" aria-label="What the dots draw">
          {VIEWS.map(([v, name], k) => (
            <button key={v} type="button" aria-pressed={k === i} onClick={() => { setI(k); setMine(true); }}>
              {name}
            </button>
          ))}
        </div>
        <div className="sw-say">
          <h3>{head}</h3>
          <p>{text}</p>
        </div>
      </div>
    </div>
  );
}
