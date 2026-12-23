import { useEffect, useRef, useState } from "react";
import { isStill } from "../utils/motion";
import { seeded, useScene } from "../utils/canvas";
import { Flaps } from "./Flaps";

// Head office and 25 branches as a city. Each job is a real process of the system,
// played with invented branches. Text comes from what the code does.
const N = 25;
const JOBS = [
  { id: "docs", name: "Documents", text: "Every morning it checks every ID, contract and certificate in every branch, and warns 90, 60 and 30 days ahead.", say: (n) => `${n} BRANCHES WARNED` },
  { id: "pay", name: "Payroll", text: "Head office opens a payroll window. Every branch sends in its absences before the window closes.", say: (n) => `${n} OF ${N} SENT IN` },
  { id: "bus", name: "Buses", text: "Drivers, licences, plates and the students on every seat, for the buses of every branch.", say: (n) => `${n} BUSES OUT` },
  { id: "year", name: "New year", text: "Before the year turns, each branch reviews every employee and every student. Head office sees who is still behind.", say: (n) => `${n} OF ${N} READY` },
  { id: "letter", name: "Letters", text: "A branch writes an experience letter. Head office approves it or sends it back, and the signed PDF comes out.", say: (n) => `${n} APPROVED` },
  { id: "move", name: "Transfers", text: "An employee changes branch, and the file, the documents and the history go along.", say: (n) => `${n} PEOPLE MOVED` },
];

const HOT = "#c147e9";
const SOFT = "#eeb0ff";
const AMBER = "#ffb547";
const RED = "#ff6b5e";

function plots(tall) {
  const out = [];
  const [D, S] = tall ? [2, 5] : [4, 3];
  for (let s = -S; s <= S; s++)
    for (let d = -D; d <= D; d++) {
      if ((s + d) & 1) continue;
      if (!s && !d) continue;
      if (!tall && Math.abs(s) === 3 && Math.abs(d) === 3) continue;
      out.push([(s + d) / 2, (s - d) / 2]);
    }
  return out.sort((a, b) => a[0] ** 2 + a[1] ** 2 - b[0] ** 2 - b[1] ** 2).slice(0, N);
}

function city(ctx, w, h, dpr, live) {
  const tall = w < 720;
  const hw = tall ? w / 5.1 : Math.min(w / 9.3, h / 4.5);
  const cx = w / 2;
  const cy = h * (tall ? 0.53 : 0.56);
  const iso = (c, r, z = 0) => [cx + (c - r) * hw, cy + (c + r) * hw * 0.5 - z];
  const rnd = seeded(41);

  const face = (g, pts, fill) => {
    g.fillStyle = fill;
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.fill();
  };
  const box = (g, c, r, a, b, z, t, [top, left, right]) => {
    face(g, [iso(c - a, r + b, z), iso(c + a, r + b, z), iso(c + a, r + b, z + t), iso(c - a, r + b, z + t)], left);
    face(g, [iso(c + a, r + b, z), iso(c + a, r - b, z), iso(c + a, r - b, z + t), iso(c + a, r + b, z + t)], right);
    face(g, [iso(c - a, r - b, z + t), iso(c + a, r - b, z + t), iso(c + a, r + b, z + t), iso(c - a, r + b, z + t)], top);
  };
  const windows = (g, c, r, a, b, z, t, color, odds) => {
    const step = Math.max(9, hw * 0.115);
    const floors = Math.floor((t - 6) / step);
    const cols = Math.max(2, Math.round((a * 2 * hw) / (step * 1.05)));
    for (let f = 0; f < floors; f++)
      for (let k = 0; k < cols; k++)
        for (const side of [0, 1]) {
          if (rnd() > odds) continue;
          const u0 = (k + 0.24) / cols;
          const u1 = (k + 0.76) / cols;
          const z0 = z + 5 + f * step;
          const z1 = z0 + step * 0.52;
          const at = (u, zz) => (side ? iso(c + a, r + b - u * 2 * b, zz) : iso(c - a + u * 2 * a, r + b, zz));
          g.globalAlpha = 0.55 + rnd() * 0.45;
          face(g, [at(u0, z0), at(u1, z0), at(u1, z1), at(u0, z1)], color);
        }
    g.globalAlpha = 1;
  };
  const maxH = hw * 2.3;
  const sprite = (c, r, paint) => {
    const cv = document.createElement("canvas");
    const sw = hw * 1.9;
    const sh = maxH + hw;
    cv.width = Math.ceil(sw * dpr);
    cv.height = Math.ceil(sh * dpr);
    const g = cv.getContext("2d");
    const [X, Y] = iso(c, r);
    g.scale(dpr, dpr);
    g.translate(sw / 2 - X, sh - hw * 0.55 - Y);
    paint(g);
    return { cv, x: X - sw / 2, y: Y - (sh - hw * 0.55), sw, sh };
  };
  const put = (s) => ctx.drawImage(s.cv, s.x, s.y, s.sw, s.sh);

  // Ground: streets everywhere, so the city runs past the edges of the screen
  const ground = document.createElement("canvas");
  ground.width = w * dpr;
  ground.height = h * dpr;
  const gg = ground.getContext("2d");
  gg.scale(dpr, dpr);
  const R = Math.ceil(w / hw / 1.4) + 6;
  gg.lineWidth = hw * 0.13;
  gg.strokeStyle = "#17171e";
  gg.beginPath();
  for (let k = -R; k <= R; k++) {
    gg.moveTo(...iso(k + 0.5, -R));
    gg.lineTo(...iso(k + 0.5, R));
    gg.moveTo(...iso(-R, k + 0.5));
    gg.lineTo(...iso(R, k + 0.5));
  }
  gg.stroke();
  gg.lineWidth = 1;
  gg.strokeStyle = "#34343f";
  gg.setLineDash([5, 8]);
  gg.stroke();

  const spots = plots(tall);
  const key = (c, r) => `${c},${r}`;
  const taken = new Set(["0,0", ...spots.map((p) => key(...p))]);
  const things = [];
  for (let c = -R; c <= R; c++)
    for (let r = -R; r <= R; r++) {
      const [x, y] = iso(c, r);
      if (taken.has(key(c, r)) || x < -hw || x > w + hw || y < -hw || y > h + maxH * 0.4) continue;
      const t = hw * (0.16 + rnd() * 0.5);
      const a = 0.2 + rnd() * 0.12;
      things.push({ s: c + r, spr: sprite(c, r, (g) => {
        box(g, c, r, a, a, 0, t, ["#1a1a21", "#131319", "#0e0e13"]);
        windows(g, c, r, a, a, 0, t, "#3a3a48", 0.3);
      }) });
    }

  const branches = spots.map(([c, r], i) => {
    const t = hw * (0.42 + rnd() * 0.72);
    const a = 0.19 + rnd() * 0.07;
    const wing = hw * (0.14 + rnd() * 0.18);
    const base = sprite(c, r, (g) => {
      face(g, [iso(c - 0.4, r - 0.4), iso(c + 0.4, r - 0.4), iso(c + 0.4, r + 0.4), iso(c - 0.4, r + 0.4)], "#1f1a26");
      box(g, c - 0.08, r - 0.08, a, a, 0, t, ["#4a4358", "#2f2a39", "#221e2b"]);
      box(g, c + 0.22, r + 0.2, 0.13, 0.13, 0, wing, ["#443d51", "#2b2634", "#1f1b27"]);
      windows(g, c - 0.08, r - 0.08, a, a, 0, t, "#5d536e", 1);
    });
    const glow = sprite(c, r, (g) => {
      windows(g, c - 0.08, r - 0.08, a, a, 0, t, "#f7ddff", 0.86);
      windows(g, c + 0.22, r + 0.2, 0.13, 0.13, 0, wing, "#f7ddff", 0.9);
    });
    const b = { c, r, i, s: c + r, base, glow, top: t, lit: 0, want: 0.35, flag: null, p: 0, k: rnd(), dist: Math.hypot(c, r) };
    things.push({ s: c + r, branch: b });
    return b;
  });
  const hqTop = hw * (tall ? 1.55 : 1.75);
  things.push({ s: 0, spr: sprite(0, 0, (g) => {
    face(g, [iso(-0.45, -0.45), iso(0.45, -0.45), iso(0.45, 0.45), iso(-0.45, 0.45)], "#2c1238");
    box(g, 0, 0, 0.34, 0.34, 0, hw * 0.3, ["#7a2f9b", "#54206b", "#3b164c"]);
    box(g, 0, 0, 0.25, 0.25, hw * 0.3, hqTop * 0.52, ["#8d38b2", "#642780", "#481a5e"]);
    box(g, 0, 0, 0.17, 0.17, hw * 0.3 + hqTop * 0.52, hqTop * 0.3, ["#d983f5", "#8d38b2", "#642780"]);
    windows(g, 0, 0, 0.34, 0.34, 0, hw * 0.3, "#ffe9ff", 0.9);
    windows(g, 0, 0, 0.25, 0.25, hw * 0.3, hqTop * 0.52, "#ffe9ff", 0.85);
    windows(g, 0, 0, 0.17, 0.17, hw * 0.3 + hqTop * 0.52, hqTop * 0.3, "#fff", 0.95);
  }) });
  things.sort((a, b) => a.s - b.s);

  // Streets run between the plots, so a trip is: out to the street, along, and in again
  const street = (a, b) => {
    const pts = [[a.c + 0.5, a.r], [a.c + 0.5, b.r + 0.5], [b.c, b.r + 0.5]];
    const len = [Math.abs(pts[1][1] - pts[0][1]), Math.abs(pts[2][0] - pts[1][0])];
    return { pts, len, all: len[0] + len[1] || 0.01 };
  };
  const along = (rt, d) => {
    const k = d < rt.len[0] ? 0 : 1;
    const f = Math.min(1, Math.max(0, (d - (k ? rt.len[0] : 0)) / (rt.len[k] || 1)));
    const [p, q] = [rt.pts[k], rt.pts[k + 1]];
    return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, k];
  };
  const HQ = { c: 0, r: 0 };
  let cars = [];
  const send = (a, b, color, done, kind = "dot", speed = 1.5) => cars.push({ rt: street(a, b), d: 0, color, done, kind, speed });
  const any = () => branches[(Math.random() * N) | 0];

  let job = -1;
  let jt = 0;
  let n = 0;
  let next = 0;
  let pulse = 0;
  const reset = (id) => {
    jt = 0;
    n = 0;
    next = 0;
    cars = [];
    for (const b of branches) {
      b.flag = null;
      b.p = 0;
      b.sent = false;
      b.want = id === "pay" || id === "year" ? 0.12 : id === "docs" ? 0.3 : 0.62;
    }
    if (id === "bus") for (let k = 0; k < (tall ? 12 : 18); k++) drive(true);
  };
  const drive = (first) => {
    send(any(), any(), "#ffffff", () => drive(), "bus", 0.9 + Math.random() * 0.5);
    if (first) cars.at(-1).d = Math.random() * cars.at(-1).rt.all;
  };

  const step = {
    docs() {
      const R2 = jt * 1.55;
      for (const b of branches)
        if (!b.sent && R2 > b.dist) {
          b.sent = true;
          b.want = 0.8;
          b.flag = b.k < 0.16 ? RED : b.k < 0.4 ? AMBER : b.k < 0.72 ? SOFT : null;
          if (b.flag) n++;
        }
      if (jt > 8) reset("docs");
      return R2;
    },
    pay() {
      for (const b of branches)
        if (!b.sent && jt > 0.5 + b.k * 5.5) {
          b.sent = true;
          send(b, HQ, SOFT, () => {
            b.want = 1;
            b.flag = HOT;
            n++;
            pulse = 1;
          }, "dot", 1.9);
        }
      if (n === N && jt > 11.5) reset("pay");
    },
    bus() {
      n = cars.length;
    },
    year(dt) {
      for (const b of branches) {
        if (b.p < 1) {
          b.p = Math.min(1, b.p + dt * (0.09 + b.k * 0.24));
          b.want = 0.12 + b.p * 0.88;
          if (b.p === 1) {
            b.flag = HOT;
            n++;
          }
        }
      }
      if (n === N && jt > 13.5) reset("year");
    },
    letter() {
      if (jt > next) {
        next = jt + 0.42;
        const b = any();
        send(b, HQ, "#ffffff", () => {
          pulse = 1;
          const ok = Math.random() < 0.82;
          send(HQ, b, ok ? HOT : AMBER, () => {
            b.want = ok ? 1 : 0.62;
            b.flag = ok ? HOT : AMBER;
            b.off = jt + 2.4;
            if (ok) n++;
          }, "letter", 2);
        }, "letter", 2);
      }
      if (n > 98) reset("letter");
    },
    move() {
      if (jt > next) {
        next = jt + 0.5;
        const a = any();
        const b = any();
        if (a !== b)
          send(a, b, HOT, () => {
            n++;
            b.flag = HOT;
            b.off = jt + 1.6;
          }, "person", 1.25);
      }
      if (n > 98) reset("move");
    },
  };

  const lineTo = (c, r, z0, z1, color, wd) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = wd;
    ctx.beginPath();
    ctx.moveTo(...iso(c, r, z0));
    ctx.lineTo(...iso(c, r, z1));
    ctx.stroke();
  };
  const drawCar = (v) => {
    const [c, r, k] = along(v.rt, v.d);
    const back = along(v.rt, Math.max(0, v.d - 0.55));
    const [x, y] = iso(c, r, 4);
    if (v.kind !== "bus") {
      ctx.strokeStyle = v.color;
      ctx.globalAlpha = 0.4;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(...iso(back[0], back[1], 4));
      if (back[2] !== k) ctx.lineTo(...iso(...v.rt.pts[1], 4));
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = v.color;
    const u = Math.max(3.2, hw * 0.04);
    if (v.kind === "bus") {
      const l = k ? [0.13, 0.055] : [0.055, 0.13];
      box(ctx, c, r, l[0], l[1], 2, hw * 0.09, ["#ffd48a", "#f0a53a", "#c9801b"]);
    } else if (v.kind === "letter") {
      const g = u * 1.5;
      ctx.fillRect(x - g, y - g * 1.9, g * 2, g * 1.4);
      ctx.strokeStyle = "#0a0a0c";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x - g, y - g * 1.9);
      ctx.lineTo(x, y - g * 1.15);
      ctx.lineTo(x + g, y - g * 1.9);
      ctx.stroke();
    } else if (v.kind === "person") {
      ctx.beginPath();
      ctx.arc(x, y - u * 3.2, u * 0.95, 0, 7);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, y - u * 0.4, u * 1.5, Math.PI, 0);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(x, y, u * 1.15, 0, 7);
      ctx.fill();
    }
  };

  return (time, dt, skip) => {
    if (job !== live.job) {
      job = live.job;
      reset(JOBS[job].id);
    }
    jt += dt;
    const id = JOBS[job].id;
    const sweep = step[id](dt);
    const trips = cars;
    cars = [];
    const ended = [];
    for (const v of trips) {
      v.d += dt * v.speed;
      (v.d < v.rt.all ? cars : ended).push(v);
    }
    for (const v of ended) v.done(); // may start a new trip
    live.count(n);
    if (skip) return;

    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(ground, 0, 0, w, h);
    if (sweep) {
      ctx.strokeStyle = HOT;
      for (const [o, al] of [[0, 0.9], [0.16, 0.45], [0.34, 0.2]]) {
        const q = Math.max(0, sweep - o) * hw * 1.41;
        ctx.globalAlpha = al * Math.max(0, 1 - sweep / 9);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(cx, cy, q, q / 2, 0, 0, 7);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    pulse = Math.max(0, pulse - dt * 2.4);
    const order = cars.map((v) => ({ v, s: (([c, r]) => c + r)(along(v.rt, v.d)) })).sort((a, b) => a.s - b.s);
    let q = 0;
    for (const o of things) {
      while (q < order.length && order[q].s < o.s) drawCar(order[q++].v);
      if (o.spr) {
        put(o.spr);
        continue;
      }
      const b = o.branch;
      b.lit += (b.want - b.lit) * Math.min(1, dt * 4);
      if (b.off && jt > b.off) {
        b.flag = null;
        b.off = 0;
        if (id === "letter") b.want = 0.62;
      }
      put(b.base);
      ctx.globalAlpha = b.lit;
      put(b.glow);
      ctx.globalAlpha = 1;
    }
    while (q < order.length) drawCar(order[q++].v);

    // Signals stand above every roof
    for (const b of branches) {
      const z = b.top + 6;
      if (id === "year" && b.p < 1) {
        lineTo(b.c - 0.08, b.r - 0.08, z, z + hw * 0.5, "#3a3a46", 4);
        lineTo(b.c - 0.08, b.r - 0.08, z, z + hw * 0.5 * b.p, SOFT, 4);
      } else if (b.flag) {
        const up = z + hw * 0.42 + Math.sin(time * 3 + b.i) * 3;
        lineTo(b.c - 0.08, b.r - 0.08, z, up, b.flag, 2);
        const [x, y] = iso(b.c - 0.08, b.r - 0.08, up);
        ctx.fillStyle = b.flag;
        ctx.globalAlpha = 0.25;
        ctx.beginPath();
        ctx.arc(x, y, 11 + Math.sin(time * 5 + b.i) * 2, 0, 7);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(x, y, 5.5, 0, 7);
        ctx.fill();
      }
    }
    const [hx, hy] = iso(0, 0, hw * 0.3 + hqTop * 0.82);
    ctx.strokeStyle = SOFT;
    ctx.globalAlpha = pulse;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(hx, hy, (1 - pulse) * hw * 0.8 + 6, ((1 - pulse) * hw * 0.8 + 6) / 2, 0, 0, 7);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.font = `700 ${tall ? 15 : 18}px "Bricolage Grotesque", sans-serif`;
    ctx.textAlign = "center";
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#0a0a0c";
    ctx.fillStyle = "#fff";
    ctx.strokeText("Head office", hx, hy - 16);
    ctx.fillText("Head office", hx, hy - 16);
  };
}

export default function City({ onJob }) {
  const [job, setJob] = useState(1);
  const [n, setN] = useState(0);
  const [mine, setMine] = useState(false);
  const live = useRef({ job: 1, count: () => {} });
  useEffect(() => {
    live.current.job = job;
    onJob?.(JOBS[job].id);
    live.current.count = (v) => setN((o) => (o === v ? o : v));
  }, [job, onJob]);
  const ref = useScene((ctx, w, h, dpr) => city(ctx, w, h, dpr, live.current), { stillAt: 5.5, maxDpr: 1.6 });

  // Walks through the jobs until the visitor picks one
  useEffect(() => {
    if (mine || isStill()) return undefined;
    const t = setTimeout(() => setJob((j) => (j + 1) % JOBS.length), 11000);
    return () => clearTimeout(t);
  }, [job, mine]);

  const j = JOBS[job];
  return (
    <div className="ci">
      <canvas ref={ref} role="img" aria-label="A city at night: head office in the middle and 25 branches around it, exchanging work." key={isStill() ? job : "live"} />
      <div className="ci-low">
        <div className="ci-jobs" role="group" aria-label="Choose what the company is doing">
          {JOBS.map((x, i) => (
            <button key={x.id} type="button" aria-pressed={i === job} onClick={() => { setJob(i); setMine(true); }}>
              {x.name}
            </button>
          ))}
        </div>
        <div className="ci-say">
          <span aria-hidden="true">
            <Flaps text={j.say(n)} len={19} />
          </span>
          <p>{j.text}</p>
        </div>
      </div>
    </div>
  );
}
