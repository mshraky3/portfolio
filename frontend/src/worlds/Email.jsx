import { useEffect, useRef, useState } from "react";
import { isStill, useMedia } from "../utils/motion";
import { useScene } from "../utils/canvas";
import { toBits } from "../utils/digits";
import Letter from "../components/contact/Letter";
import stamp from "../assets/me/stamp.webp";
import { Words, World, project } from "./World";
import "./Email.css";

// The real send path (lib/send.ts), drawn as a metro map: every check is a station,
// every way an email can end is a line of its own. Emails run on a canvas over it.
const CHECKS = [
  ["key", "Knows the sender"],
  ["origin", "Real website"],
  ["same", "Not sent before"],
  ["block", "Address OK"],
  ["flood", "Not a flood"],
];
const EXITS = [
  ["origin", "Dropped", "test site"],
  ["same", "Repeat", "a copy"],
  ["block", "Held back", "it bounced"],
  ["flood", "Counted", "not sent"],
];
const SENDERS = ["SQB", "HR", "This site"];
// Every kind of message the projects have, and who it belongs to
const JOBS = [
  ["Error alerts", 0], ["Nightly report", 0], ["Campaigns", 0], ["Sign-in codes", 0],
  ["Error alerts", 1], ["Expiry alerts", 1], ["Sign-in codes", 1],
  ["Visitor alerts", 2], ["Contact form", 2],
];
const MINE = new Set([0, 1, 4, 7, 8]); // the kinds that come to my own inbox
const DESIGNS = ["Arabic code", "Arabic notice", "English code", "English notice"];

function wide() {
  const X = { key: 330, origin: 416, same: 502, block: 588, flood: 674, tpl: 760 };
  const T = 330;
  const inbox = [78, 124, 170, 216, T, 444, 490, 536, 584];
  const drop = (y) => Math.abs(y - T);
  return {
    box: [1400, 790],
    gap: 15,
    zones: [["Nine things to say", 0, 290], ["Should it go at all?", 290, 717], ["What should it look like?", 717, 957], ["Which way out?", 957, 1262], ["Inboxes", 1262, 1400]],
    src: [`M214 142 H232 L276 186 V266 L325 ${T - 15}`, `M214 ${T} H330`, `M214 512 H232 L276 468 V394 L325 ${T + 15}`],
    feeds: [82, 122, 162, 202, 290, 330, 370, 492, 532].map((y, i) => ({ y, d: `M136 ${y} C176 ${y} 172 ${[142, T, 512][JOBS[i][1]]} 214 ${[142, T, 512][JOBS[i][1]]}` })),
    srcText: [[230, 126, "start"], [205, T - 24, "start"], [230, 540, "start"]],
    trunk: [-15, 0, 15].map((o) => `M325 ${T + o} H760`),
    trunkEnd: 435,
    st: CHECKS.map(([id, name]) => ({ id, name, x: X[id], y: T, lx: X[id] + 6, ly: T - 38, rot: -38 })),
    tpl: { x: 760, y: T, lx: 738, ly: T + 96, anchor: "start", name: "Pick a design" },
    designs: [264, 308, 352, 396].map((y) => `M760 ${T} L${760 + drop(y)} ${y} H${990 - drop(y)} L990 ${T}`),
    designText: [264, 308, 352, 396].map((y) => [875, y - 8]),
    lane: { x: 990, y: T, lx: 986, ly: T + 96, anchor: "middle", name: "Pick a lane" },
    exits: EXITS.map(([id, a, b]) => ({ id, a, b, d: `M${X[id]} ${T} L${X[id] + 50} ${T + 50} V566`, x: X[id] + 50, y: 592, lx: X[id] + 50, ly: 684, anchor: "middle" })),
    lanes: [
      ["Main lane", `M990 ${T} H1210`, 1100, T - 16, "middle"],
      ["Second lane", `M990 ${T} L1070 250 H1130 L1210 ${T}`, 1100, 234, "middle"],
      ["Gmail", `M990 ${T} L1070 410 H1130 L1210 ${T}`, 1100, 394, "middle"],
    ],
    sent: { x: 1210, y: T, lx: 1206, ly: T + 62, anchor: "middle", name: "Sent" },
    fan: inbox.map((y) => `M1210 ${T} C1280 ${T} 1262 ${y} 1340 ${y}`),
    inbox: inbox.map((y) => [1340, y]),
    me: { i: 4, x: 1348, y: T, r: 44, ly: T + 68 },
    retry: `M1210 ${T} V160 H990 V${T}`,
    retryText: [1100, 146, "middle"],
    parked: `M1100 160 V84 H330 V${T}`,
    parkedText: [350, 74, "start"],
    back: `M1340 584 V740 H588 V${T}`,
    backText: [1330, 768, "end"],
    log: `M466 618 V648 H1210 V${T}`,
    logText: [1196, 636, "end"],
  };
}
function tall() {
  const Y = { key: 150, origin: 226, same: 302, block: 378, flood: 454, tpl: 530, lane: 606 };
  const T = 150;
  const inbox = [40, 90, 190, 290, 340];
  return {
    box: [390, 1172],
    top: -100,
    jobText: [48, 150, 258],
    gap: 11,
    src: [`M55 52 V66 L${T - 11} 146 V150`, `M${T} 52 V150`, `M262 52 V72 L${T + 11} 146 V150`],
    srcText: [[55, 32, "middle"], [T, 32, "middle"], [262, 32, "middle"]],
    trunk: [-11, 0, 11].map((o) => `M${T + o} 150 V606`),
    trunkEnd: 456,
    st: [...CHECKS, ["tpl", "Pick a design"]].map(([id, name]) => ({ id, name, x: T, y: Y[id], lx: T - 34, ly: Y[id] + 5, anchor: "end" })),
    lane: { x: T, y: 606, lx: T - 34, ly: 602, anchor: "end", name: "Pick a lane" },
    exits: EXITS.map(([id, a, b]) => ({ id, a, b, d: `M${T} ${Y[id]} H262`, x: 262, y: Y[id], lx: 296, ly: Y[id] - 3, anchor: "start" })),
    lanes: [
      ["Main", `M${T} 606 V850`, T + 12, 734, "start"],
      ["Second", `M${T} 606 L74 682 V774 L${T} 850`, 84, 734, "start"],
      ["Gmail", `M${T} 606 L226 682 V774 L${T} 850`, 238, 734, "start"],
    ],
    sent: { x: T, y: 850, lx: T - 28, ly: 862, anchor: "end", name: "Sent" },
    fan: inbox.map((x) => `M${T} 850 C${T} 910 ${x} 900 ${x} 966`),
    inbox: inbox.map((x) => [x, 966]),
    me: { i: 2, x: 190, y: 974, r: 36, ly: 1034 },
    retry: `M${T} 850 H330 V606 H${T}`,
    retryText: [322, 880, "middle"],
    back: `M40 966 V1044 H12 V352 L24 340 H112 L${T} 378`,
    backText: [28, 1062, "start"],
  };
}
const MAPS = { wide: wide(), tall: tall() };
const NONE = [];
const CAP = 95;
const DAY = 250;
const COLOR = ["#c147e9", "#17101d", "#7f6f92"];
const SAY = {
  live: ["A normal day", "Nine kinds of message from three projects. They all pass the same checks, one function from start to finish, with no queue."],
  rush: ["A campaign to 100 people", "At 95 in 24 hours the main lane closes and the second opens. When that is full too, Gmail takes over. Nothing is refused."],
  alarm: ["A page breaks, and 47 visitors hit it", "Every crash, in a browser or on a server, reports itself. The first goes out at once. The other 46 are the same error, so they are counted and not sent."],
  report: ["The nightly report", "Signups, payments, reported questions and the errors of the day are gathered into one email, every night."],
  twice: ["The same code, twice", "Each request can carry its own key. The gateway knows this one, so it gives back the first answer and sends nothing."],
  bounce: ["An address that does not exist", "The bounce travels all the way back and closes that address. The next email to it never leaves."],
  fail: ["A send that fails", "It tries again, twice, on the spot. If it still fails, it waits and goes out with the next request."],
};
// What the visitor's own message says at each stop
const TELL = { key: "I know this sender", origin: "Real website", same: "Not a repeat", block: "The address works", flood: "Not a flood", tpl: "Gets its design" };
const YOURS = {
  ride: ["Your message is on its way", "It takes the same road as every other email: the checks, a design, a lane, then my inbox."],
  got: ["Your message reached me", "I usually reply the same day."],
  lost: ["That did not go through", "Your text is still in the letter. Try again, or write to me on WhatsApp."],
};
const ACTS = [["rush", "Send a campaign"], ["alarm", "Break a page"], ["report", "Nightly report"], ["bounce", "Bounce one"], ["fail", "Fail a send"], ["twice", "Send it twice"]];

// Turns an SVG path into evenly spaced points once, so moving along it is a lookup
function sample(d) {
  const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
  p.setAttribute("d", d);
  const len = p.getTotalLength();
  const n = Math.ceil(len / 3);
  const pts = new Float32Array((n + 1) * 2);
  for (let i = 0; i <= n; i++) {
    const q = p.getPointAtLength((len * i) / n);
    pts[i * 2] = q.x;
    pts[i * 2 + 1] = q.y;
  }
  return { len, n, pts, at: (s) => { const i = Math.min(n, Math.max(0, Math.round((s / len) * n))) * 2; return [pts[i], pts[i + 1]]; } };
}

function machine(map, ctx, w, api) {
  const k = w / map.box[0];
  const S = (d) => (d ? sample(d) : null);
  const path = { src: map.src.map(S), feeds: (map.feeds || NONE).map((f) => S(f.d)), trunk: map.trunk.map(S), designs: (map.designs || NONE).map(S), lanes: map.lanes.map((l) => S(l[1])), fan: map.fan.map(S), retry: S(map.retry), back: S(map.back), exits: map.exits.map((e) => S(e.d)) };
  const isTall = map.box[0] < 500;
  const first = map.st[0];
  const stop = Object.fromEntries(map.st.map((s) => [s.id, isTall ? s.y - first.y : s.x - 325]));
  const speed = isTall ? 190 : 250;
  const u = isTall ? 1 : 1.12;
  let mail = [];
  let rings = [];
  let soon = [];
  let t = 0;
  let next = 0;
  const row = (m, end, bad) => api.log([SENDERS[m.who], JOBS[m.job][0], end, bad]);
  const n = { lanes: [18, 0, 0], exits: [0, 0, 0, 0], total: 18 };

  const add = (o = {}) => {
    const job = o.job ?? (Math.random() * JOBS.length) | 0;
    const who = JOBS[job][1];
    const m = { leg: path.feeds.length ? "feeds" : "src", i: path.feeds.length ? job : who, job, who, look: (Math.random() * 4) | 0, s: 0, fate: "ok", ...o };
    mail.push(m);
  };
  let calm = 0; // 1 while the visitor's message is on the road: the others step back
  let ticks = [];
  let sparks = [];
  let note = null;
  const later = (dt, f) => soon.push([t + dt, f]);
  const ring = (x, y, c, r = 13) => rings.push({ x, y, c, r, a: 0 });
  const heart = (who) => ring(...path.src[who].at(0), "#d5262b", 24);
  const act = {
    mine: () => {
      const bits = toBits(api.text.slice(0, 40)).join("");
      ticks = [];
      note = null;
      add({ job: 8, mine: 1, big: 1, fail: 0, bits, trail: [], say: "Your message", hold: isTall ? 0.25 : 0.5, c: "#a21caf" });
    },
    rush: () => { for (let i = 0; i < 100; i++) later(i * 0.05, () => add({ job: 2 })); },
    alarm: () => {
      for (let i = 0; i < 47; i++) later(i * 0.07, () => {
        add({ job: 0, fate: i ? "flood" : "ok", c: "#d5262b", big: !i });
        if (i % 6 === 0) heart(0);
      });
    },
    report: () => {
      for (let i = 0; i < 40; i++) later(i * 0.05, () => path.feeds.length && add({ job: i % 4, bit: 1 }));
      later(path.feeds.length ? 2.6 : 0.2, () => { heart(0); add({ job: 1, big: 1 }); });
    },
    twice: () => { add({ job: 3, big: 1 }); later(0.9, () => add({ job: 3, fate: "same", big: 1 })); },
    bounce: () => { add({ job: 2, bounce: 1, big: 1, f: isTall ? 0 : map.fan.length - 1 }); later(15, () => add({ job: 2, fate: "block", big: 1 })); },
    fail: () => add({ job: 6, fail: 2, big: 1 }),
  };

  const stopAt = (m, at, say) => {
    ticks.push({ x: at.x, y: at.y, t: 0 });
    ring(at.x, at.y, "#a21caf", 22);
    m.say = say;
    m.hold = isTall ? 0.18 : 0.42;
  };
  const inboxFor = (m) => {
    if (m.mine || MINE.has(m.job)) return map.me.i;
    const i = (Math.random() * (map.fan.length - 1)) | 0;
    return i < map.me.i ? i : i + 1;
  };
  // A dark label that stays inside the map
  const label = (text, x, y) => {
    ctx.font = `700 ${isTall ? 15 : 19}px "Bricolage Grotesque", sans-serif`;
    const half = ctx.measureText(text).width / 2 + 13;
    const h = isTall ? 30 : 36;
    const cx = Math.min(map.box[0] - half - 4, Math.max(half + 4, x));
    ctx.fillStyle = "#17101d";
    ctx.beginPath();
    ctx.roundRect(cx - half, y, half * 2, h, h / 2);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, cx, y + h / 2 + 1);
  };
  const arrive = (m) => {
    if (m.leg === "feeds") {
      if (m.bit) return false;
      Object.assign(m, { leg: "src", i: m.who, s: 0 });
    } else if (m.leg === "src") Object.assign(m, { leg: "trunk", s: 0 });
    else if (m.leg === "trunk" && path.designs.length) {
      if (m.mine) stopAt(m, map.tpl, TELL.tpl);
      ring(map.tpl.x, map.tpl.y, "#c147e9", 18);
      Object.assign(m, { leg: "designs", i: m.look, s: 0 });
    } else if (m.leg === "trunk" || m.leg === "designs") {
      const lane = n.lanes[0] < CAP ? 0 : n.lanes[1] < CAP ? 1 : 2;
      Object.assign(m, { leg: "lanes", i: lane, s: 0 });
      if (m.mine) stopAt(m, map.lane, `Takes ${["the main lane", "the second lane", "Gmail"][lane]}`);
      n.lanes[lane]++;
      n.total++;
      if (n.total > DAY) later(2.5, () => { n.lanes = [0, 0, 0]; n.exits = [0, 0, 0, 0]; n.total = 0; });
    } else if (m.leg === "lanes") {
      if (m.mine && api.result === "wait") {
        // the animation never says "sent" before the server does
        m.say = "Waiting for the server";
        m.hold = isTall ? 0.35 : 0.7;
        ring(map.sent.x, map.sent.y, "#a21caf", 20);
        return true;
      }
      if (m.mine) stopAt(m, map.sent, "Sent");
      if (m.fail > 0) {
        m.fail--;
        ring(map.sent.x, map.sent.y, "#d5262b", 20);
        Object.assign(m, { leg: "retry", s: 0 });
      } else {
        ring(map.sent.x, map.sent.y, "#6a1b9a", 16);
        Object.assign(m, { leg: "fan", via: m.i, i: m.f ?? inboxFor(m), s: 0 });
      }
    } else if (m.leg === "retry") Object.assign(m, { leg: "lanes", s: 0, i: m.i });
    else if (m.leg === "fan") {
      const [x, y] = map.inbox[m.i];
      if (m.mine) {
        for (let i = 0; i < 46; i++) sparks.push({ a: Math.random() * 6.3, v: 60 + Math.random() * 190, t: 0, d: m.bits[i % m.bits.length] });
        for (const r of [0, 14, 30]) ring(map.me.x, map.me.y, "#a21caf", map.me.r + r);
        note = { text: "It reached me", t: 5 };
        api.log(["You", "Your message", "Delivered", 0], 1);
        api.end?.("ok");
        return false;
      }
      ring(x, y, m.bounce ? "#d5262b" : "#c147e9", 9);
      row(m, m.bounce ? "Bounced" : ["Main lane", "Second lane", "Gmail"][m.via], m.bounce);
      if (!m.bounce) return false;
      Object.assign(m, { leg: "back", s: 0, c: "#d5262b", bounce: 0 });
    } else if (m.leg === "back") {
      const b = map.st.find((s) => s.id === "block");
      ring(b.x, b.y, "#d5262b", 22);
      return false;
    } else if (m.leg === "exits") {
      const e = map.exits[m.i];
      n.exits[m.i]++;
      row(m, e.a, 1);
      ring(e.x, e.y, "#d5262b", 24);
      return false;
    }
    return true;
  };
  const track = (m) => (Array.isArray(path[m.leg]) ? path[m.leg][m.leg === "trunk" ? m.who : m.i] : path[m.leg]);
  const colorOf = (m) => m.c || COLOR[m.who];

  return (_, dt, skip) => {
    t += dt;
    if (api.act) {
      act[api.act]();
      api.act = null;
    }
    if (t > next) {
      next = t + 0.16 + Math.random() * 0.3;
      const x = Math.random();
      add({ fate: x < 0.03 ? "origin" : x < 0.06 ? "same" : x < 0.085 ? "block" : x < 0.12 ? "flood" : "ok", fail: Math.random() < 0.02 ? 1 : 0 });
    }
    soon = soon.filter(([at, f]) => (at > t ? true : (f(), false)));

    mail = mail.filter((m) => {
      if (m.mine) {
        api.pos = track(m).at(m.s);
        if (api.result === "bad") {
          for (const r of [0, 14, 28]) ring(...api.pos, "#d5262b", 20 + r);
          api.end?.("bad");
          return false;
        }
        if (m.hold > 0) {
          m.hold -= dt;
          return true;
        }
      }
      const p = track(m);
      const was = m.s;
      m.s += dt * speed * (m.mine ? (isTall ? 1.7 : 0.92) : 1) * (m.leg === "back" ? 1.5 : m.leg === "retry" ? 1.2 : 1);
      if (m.leg === "trunk") {
        if (m.mine) {
          const s = map.st.find((q) => was < stop[q.id] && m.s >= stop[q.id]) || (was === 0 && map.st[0]);
          if (s) {
            m.s = Math.max(stop[s.id], 0.01);
            stopAt(m, s, TELL[s.id]);
          }
          return m.s >= p.len ? arrive(m) : true;
        }
        const off = stop[m.fate];
        if (off !== undefined && was < off && m.s >= off) {
          const e = map.exits.findIndex((q) => q.id === m.fate);
          Object.assign(m, { leg: "exits", i: e, s: 0 });
          return true;
        }
        if (off === undefined || m.s < off) for (const s of map.st) if (was < stop[s.id] && m.s >= stop[s.id] && Math.random() < 0.3) ring(s.x, s.y, "#c147e9", 11);
      }
      return m.s >= p.len ? arrive(m) : true;
    });
    api.show(n);
    if (skip) return;

    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.save();
    ctx.scale(k, k);
    ctx.translate(0, -(map.top || 0));
    const mine = mail.find((m) => m.mine);
    calm += ((mine ? 1 : 0) - calm) * Math.min(1, dt * 4);
    const rest = 1 - calm * 0.78;
    for (const r of rings) {
      r.a += dt * 2.2;
      ctx.globalAlpha = Math.max(0, 1 - r.a);
      ctx.strokeStyle = r.c;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r + r.a * 20, 0, 7);
      ctx.stroke();
    }
    rings = rings.filter((r) => r.a < 1);
    ctx.lineCap = "round";
    for (const m of mail) {
      if (m.mine) continue;
      const p = track(m);
      const [x, y] = p.at(m.s);
      const c = colorOf(m);
      const b = m.big ? 1.6 : m.bit ? 0.55 : 1;
      ctx.globalAlpha = 0.5 * rest;
      ctx.strokeStyle = c;
      ctx.lineWidth = 3 * b;
      ctx.beginPath();
      ctx.moveTo(...p.at(m.s - 30));
      ctx.lineTo(...p.at(m.s - 15));
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.globalAlpha = rest;
      ctx.fillStyle = c;
      const W = 7.5 * u * b;
      const H = 5.4 * u * b;
      ctx.fillRect(x - W - 1.5, y - H - 1.5, W * 2 + 3, H * 2 + 3);
      ctx.fillStyle = "#fff";
      ctx.fillRect(x - W, y - H, W * 2, H * 2);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x - W, y - H);
      ctx.lineTo(x, y + H * 0.25);
      ctx.lineTo(x + W, y - H);
      ctx.stroke();
    }

    // The visitor's own message: bigger, with its own bits behind it and a tick at each stop
    ctx.globalAlpha = 1;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const q of ticks) {
      q.t += dt;
      const s = Math.min(1, q.t * 5) * (mine ? 1 : Math.min(1, calm * 1.4));
      if (s < 0.05) continue;
      ctx.fillStyle = "#a21caf";
      ctx.beginPath();
      ctx.arc(q.x, q.y, 13 * s, 0, 7);
      ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 3.2 * s;
      ctx.beginPath();
      ctx.moveTo(q.x - 5.5 * s, q.y);
      ctx.lineTo(q.x - 1.5 * s, q.y + 4.5 * s);
      ctx.lineTo(q.x + 6 * s, q.y - 4.5 * s);
      ctx.stroke();
    }
    if (mine) {
      const [x, y] = track(mine).at(mine.s);
      const tr = mine.trail;
      if (!tr.length || Math.hypot(tr[0][0] - x, tr[0][1] - y) > 13) {
        tr.unshift([x, y, mine.bits[(mine.at = (mine.at || 0) + 1) % mine.bits.length]]);
        if (tr.length > 17) tr.pop();
      }
      ctx.font = `700 ${isTall ? 15 : 17}px "IBM Plex Mono", monospace`;
      ctx.fillStyle = "#a21caf";
      ctx.strokeStyle = "#f7f2fb";
      ctx.lineWidth = 6;
      ctx.lineJoin = "round";
      for (let i = 2; i < tr.length; i++) {
        ctx.globalAlpha = 1 - i / 17;
        ctx.strokeText(tr[i][2], tr[i][0], tr[i][1]);
        ctx.fillText(tr[i][2], tr[i][0], tr[i][1]);
      }
      ctx.globalAlpha = 1;
      const beat = 1 + Math.sin(t * 7) * 0.05;
      const W = 21 * beat;
      const H = 15 * beat;
      ctx.fillStyle = "#a21caf";
      ctx.fillRect(x - W - 3, y - H - 3, W * 2 + 6, H * 2 + 6);
      ctx.fillStyle = "#fff";
      ctx.fillRect(x - W, y - H, W * 2, H * 2);
      ctx.strokeStyle = "#a21caf";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - W, y - H);
      ctx.lineTo(x, y + H * 0.2);
      ctx.lineTo(x + W, y - H);
      ctx.stroke();
      if (mine.leg !== "fan") label(mine.say, x, y + H + 12);
    }
    if (sparks.length) {
      ctx.font = `700 ${isTall ? 15 : 18}px "IBM Plex Mono", monospace`;
      ctx.textAlign = "center";
      ctx.fillStyle = "#a21caf";
      for (const q of sparks) {
        q.t += dt;
        const r = map.me.r + q.v * (1 - (1 - Math.min(1, q.t / 1.6)) ** 3);
        ctx.globalAlpha = Math.max(0, 1 - q.t / 1.6);
        ctx.fillText(q.d, map.me.x + Math.cos(q.a) * r, map.me.y + Math.sin(q.a) * r);
      }
      sparks = sparks.filter((q) => q.t < 1.6);
      ctx.globalAlpha = 1;
    }
    if (note) {
      note.t -= dt;
      label(note.text, map.me.x, map.me.y - map.me.r - 48);
      if (note.t < 0) note = null;
    }
    ctx.restore();
  };
}

export function Metro({ onLane, remote }) {
  const isWide = useMedia("(min-width: 900px)");
  const map = isWide ? MAPS.wide : MAPS.tall;
  const [act, setAct] = useState("live");
  const [lane, setLane] = useState(0);
  const texts = useRef({});
  const api = useRef({ act: null, show: () => {}, log: () => {} });
  const [log, setLog] = useState([]);
  useEffect(() => {
    let id = 0;
    let at = 0;
    api.current.log = (line, keep) => {
      const now = performance.now();
      if (!keep && now - at < 260 && !line[3] && !isStill()) return; // readable, not a blur
      at = now;
      id += 1;
      setLog((l) => [{ id, line }, ...l].slice(0, 6));
    };
  }, []);
  useEffect(() => {
    const was = {};
    api.current.show = (n) => {
      const put = (id, v) => {
        if (was[id] === v) return;
        was[id] = v;
        if (texts.current[id]) texts.current[id].textContent = v;
      };
      n.exits.forEach((v, i) => put(`e${i}`, v));
      n.lanes.forEach((v, i) => put(`l${i}`, i < 2 ? `${v} of ${CAP}` : `${v} sent`));
      const open = n.lanes[0] < CAP ? 0 : n.lanes[1] < CAP ? 1 : 2;
      setLane((o) => (o === open ? o : open));
    };
  }, [isWide]);
  useEffect(() => onLane?.(lane), [lane, onLane]);
  const ref = useScene((ctx, w) => machine(map, ctx, w, api.current), { stillAt: 14 });
  const T = (id) => (el) => (texts.current[id] = el);
  const [title, text] = SAY[act] || YOURS[act];
  const mapEl = useRef(null);
  useEffect(() => {
    if (!remote) return undefined;
    remote.current = { api: api.current, map, el: mapEl, say: setAct };
    return () => (remote.current = null);
  }, [remote, map]);
  const run = (id) => {
    setAct(id);
    api.current.act = id;
  };

  return (
    <div className="mt">
      <div className="mt-map" ref={mapEl} key={isWide ? "w" : "t"}>
        <svg viewBox={`0 ${map.top || 0} ${map.box.join(" ")}`} role="img" aria-label="Map of the gateway. Error alerts, reports, campaigns, codes and messages from SQB, the HR platform and this site pass five checks and get a design, then takes one of three lanes to the inbox. Four exits stop an email, a loop retries it, and bounces travel back to block the address.">
          {(map.zones || NONE).map(([name, x0, x1], i) => (
            <g key={name}>
              {i % 2 ? <rect className="mt-zone" x={x0} y="-6" width={x1 - x0} height="802" rx="22" /> : null}
              <text className="mt-z" x={(x0 + x1) / 2} y="28" textAnchor="middle">
                {name}
              </text>
            </g>
          ))}
          {map.log ? <path className="mt-log" d={map.log} /> : null}
          {map.log ? map.exits.map((e) => <path key={e.id} className="mt-log" d={`M${e.x} 618 V648`} />) : null}
          {map.parked ? <path className="mt-park" d={map.parked} /> : null}
          <path className="mt-retry" d={map.retry} />
          <path className="mt-back" d={map.back} />
          {map.fan.map((d) => (
            <path key={d} className="mt-fan" d={d} />
          ))}
          {map.exits.map((e) => (
            <path key={e.id} className="mt-exit" d={e.d} />
          ))}
          {(map.designs || NONE).map((d) => (
            <path key={d} className="mt-design" d={d} />
          ))}
          {[1, 2, 0].sort((a, b) => (a === lane) - (b === lane)).map((i) => (
            <path key={i} className="mt-lane" data-on={i === lane || undefined} data-full={(i < lane && i < 2) || undefined} d={map.lanes[i][1]} />
          ))}
          {[...map.src, ...map.trunk].map((d, i) => (
            <path key={d} className="mt-trunk" d={d} stroke={COLOR[i % 3]} />
          ))}
          {(map.feeds || NONE).map((f, i) => (
            <g key={f.y}>
              <path className="mt-feed" d={f.d} stroke={COLOR[JOBS[i][1]]} />
              <circle className="mt-job" cx="136" cy={f.y} r="7" stroke={COLOR[JOBS[i][1]]} />
              <text className="mt-j" x="120" y={f.y + 5} textAnchor="end">
                {JOBS[i][0]}
              </text>
            </g>
          ))}
          {(map.jobText || NONE).map((x, who) =>
            JOBS.filter((j) => j[1] === who).map(([name], i, all) => (
              <text key={name} className="mt-s" x={x} y={10 - (all.length - 1 - i) * 21} textAnchor="middle">
                {name}
              </text>
            )),
          )}
          {SENDERS.map((name, i) => {
            const [, sx, sy] = /M(\d+) (\d+)/.exec(map.src[i]);
            const [x, y, anchor] = map.srcText[i];
            return (
              <g key={name}>
                <circle className="mt-stop" cx={sx} cy={sy} r="10" />
                <text className="mt-b" x={x} y={y} textAnchor={anchor}>
                  {name}
                </text>
              </g>
            );
          })}
          {(map.designText || NONE).map(([x, y], i) => (
            <text key={y} className="mt-s" x={x} y={y} textAnchor="middle">
              {DESIGNS[i]}
            </text>
          ))}
          {map.st.map((s) => (
            <g key={s.id}>
              <rect className="mt-stop" x={s.x - (isWide ? 9 : map.gap + 11)} y={s.y - (isWide ? map.gap + 11 : 9)} width={isWide ? 18 : map.gap * 2 + 22} height={isWide ? map.gap * 2 + 22 : 18} rx="9" />
              <text x={s.lx} y={s.ly} textAnchor={s.anchor} transform={s.rot ? `rotate(${s.rot} ${s.lx} ${s.ly})` : undefined}>
                {s.name}
              </text>
            </g>
          ))}
          {[map.tpl, map.lane, map.sent].filter(Boolean).map((s) => (
            <g key={s.name}>
              <circle className="mt-hub" cx={s.x} cy={s.y} r={isWide ? 21 : 19} />
              <text className="mt-b" x={s.lx} y={s.ly} textAnchor={s.anchor}>
                {s.name}
              </text>
            </g>
          ))}
          {map.exits.map((e, i) => (
            <g key={e.id}>
              <circle className="mt-end" cx={e.x} cy={e.y} r="25" />
              <text className="mt-num" x={e.x} y={e.y + 6} textAnchor="middle" ref={T(`e${i}`)}>
                0
              </text>
              <text className="mt-b" x={e.lx} y={e.ly} textAnchor={e.anchor}>
                {e.a}
              </text>
              <text className="mt-s" x={e.lx} y={e.ly + (isWide ? 20 : 17)} textAnchor={e.anchor}>
                {e.b}
              </text>
            </g>
          ))}
          {map.lanes.map(([name, , x, y, anchor], i) => (
            <g key={name}>
              <text className="mt-b" x={x} y={y} textAnchor={anchor}>
                {name}
              </text>
              <text className="mt-s" x={x} y={y + (isWide ? 40 : 18)} textAnchor={anchor} ref={T(`l${i}`)} />
            </g>
          ))}
          {map.inbox.map(([x, y], i) => i === map.me.i ? null : (
            <circle key={`${x}${y}`} className="mt-in" cx={x} cy={y} r="8" />
          ))}
          <clipPath id="mt-face">
            <circle cx={map.me.x} cy={map.me.y} r={map.me.r} />
          </clipPath>
          <image href={stamp} x={map.me.x - map.me.r} y={map.me.y - map.me.r} width={map.me.r * 2} height={map.me.r * 2} clipPath="url(#mt-face)" />
          <circle className="mt-me" cx={map.me.x} cy={map.me.y} r={map.me.r} />
          <text className="mt-b" x={map.me.x} y={map.me.ly} textAnchor="middle">
            My inbox
          </text>
          <text className="mt-amber" x={map.retryText[0]} y={map.retryText[1]} textAnchor={map.retryText[2]}>
            {isWide ? "Failed? Again, twice" : "Failed? Again"}
          </text>
          {map.parked ? (
            <text className="mt-amber" x={map.parkedText[0]} y={map.parkedText[1]} textAnchor={map.parkedText[2]}>
              Still failing? It waits, then leaves with the next request
            </text>
          ) : null}
          <text className="mt-red" x={map.backText[0]} y={map.backText[1]} textAnchor={map.backText[2]}>
            Bounces and complaints come back
          </text>
          {map.log ? (
            <text className="mt-s" x={map.logText[0]} y={map.logText[1]} textAnchor={map.logText[2]}>
              Everything is written to the delivery log
            </text>
          ) : null}
        </svg>
        <canvas ref={ref} aria-hidden="true" />
      </div>
      <div className="mt-ctl">
        <div>
          <div role="status">
            <h3>{title}</h3>
            <p>{text}</p>
          </div>
          {isStill() ? null : (
            <div className="mt-acts" role="group" aria-label="Try the gateway">
              {ACTS.map(([id, label]) => (
                <button key={id} type="button" aria-pressed={act === id} onClick={() => run(id)}>
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="mt-list" aria-hidden="true">
          <h3>Delivery log</h3>
          <ul>
            {log.map(({ id, line: [who, look, end, bad] }) => (
              <li key={id} data-bad={bad ? true : undefined}>
                <b>{who}</b>
                <span>{look}</span>
                <span>{end}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Keeps the message in view while it travels. The visitor's own scroll always wins.
function follow(where, pull) {
  let raf = 0;
  const stop = () => {
    cancelAnimationFrame(raf);
    for (const e of ["wheel", "touchstart", "keydown", "pointerdown"]) window.removeEventListener(e, stop);
  };
  const step = () => {
    const y = where();
    if (y !== null) {
      const gap = y - window.innerHeight * 0.44;
      if (Math.abs(gap) > 1) window.scrollBy({ top: gap * pull, behavior: "instant" });
    }
    raf = requestAnimationFrame(step);
  };
  for (const e of ["wheel", "touchstart", "keydown", "pointerdown"]) window.addEventListener(e, stop, { passive: true });
  raf = requestAnimationFrame(step);
  return stop;
}

// The contact form of the site: what the visitor writes is folded into an envelope,
// lands on the map as a "Contact form" message, and rides to my inbox while it is
// really being sent.
export default function Email() {
  const remote = useRef(null);
  const box = useRef(null);
  const env = useRef(null);

  async function ride(form, text, sent) {
    const r = remote.current;
    if (isStill() || !r || !form.animate) {
      r?.say("ride");
      const ok = await sent.then(() => true, () => false);
      remote.current?.say(ok ? "got" : "lost");
      return ok;
    }
    const { api, map, el } = r;
    api.result = "wait";
    api.text = text;
    api.pos = null;
    sent.then(() => (api.result = "ok"), () => (api.result = "bad"));

    const e = env.current;
    const [sheet, flap] = [e.querySelector(".ev-sheet"), e.querySelector(".ev-flap")];
    sheet.textContent = text.slice(0, 150);
    const b = box.current.getBoundingClientRect();
    const f = form.getBoundingClientRect();
    const m = el.current.getBoundingClientRect();
    const k = m.width / map.box[0];
    const [sx, sy] = map.feeds ? [136, map.feeds[8].y] : [262, 52];
    const from = [f.left - b.left + f.width / 2, f.top - b.top + f.height / 2];
    const to = [m.left - b.left + sx * k, m.top - b.top + (sy - (map.top || 0)) * k];
    const put = ([x, y], s = 1, turn = 0) => `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${s}) rotate(${turn}deg)`;
    const start = window.scrollY;
    const stop = follow(() => {
      const now = el.current?.getBoundingClientRect();
      if (!now) return null;
      if (now.height < window.innerHeight * 0.94) return api.fly ? now.top + now.height / 2 - window.innerHeight * 0.1 : null;
      if (api.pos) return now.top + (api.pos[1] - (map.top || 0)) * k;
      return api.fly ? now.top + (sy - (map.top || 0)) * k : null;
    }, map.feeds ? 0.075 : 0.13);
    const T = map.feeds ? 1 : 0.62; // phones: quicker
    const old = [];
    const play = (node, frames, o) => {
      const a = node.animate(frames, { fill: "forwards", easing: "cubic-bezier(.5,0,.2,1)", ...o });
      old.push(a);
      return a.finished.catch(() => {});
    };
    e.style.visibility = "visible";
    try {
      play(form, [{ transform: "none", opacity: 1 }, { transform: "scale(.62)", opacity: 0 }], { duration: 380 * T });
      play(sheet, [{ transform: "translateY(-96px) scale(1.12)" }, { transform: "translateY(-96px)", offset: 0.4 }, { transform: "none" }], { duration: 900 * T });
      await play(e, [{ transform: put(from, 1.25), opacity: 0 }, { transform: put(from), opacity: 1, offset: 0.4 }, { transform: put(from), opacity: 1 }], { duration: 900 * T });
      flap.style.zIndex = 3;
      await play(flap, [{ transform: "scaleY(-1)" }, { transform: "scaleY(1)" }], { duration: 280 * T });
      api.fly = true;
      r.say("ride");
      const mid = [from[0] + (to[0] - from[0]) * 0.35, from[1] + (to[1] - from[1]) * 0.25 - 70];
      await play(e, [{ transform: put(from) }, { transform: put(mid, 0.72, to[0] < from[0] ? -14 : 14), offset: 0.42 }, { transform: put(to, (48 * k) / 240) }], { duration: 1150 * T, easing: "ease-in-out" });
      e.style.visibility = "hidden";
      const end = new Promise((done) => (api.end = done));
      api.act = "mine";
      // If the visitor scrolls away the map stands still: the answer still arrives.
      const real = sent.then(() => wait(15000), () => wait(3000)).then(() => (api.result === "ok" ? "ok" : "bad"));
      const ok = (await Promise.race([end, real])) === "ok";
      remote.current?.say(ok ? "got" : "lost");
      await wait(ok ? 1500 : 900);
      stop();
      if (!ok) window.scrollTo({ top: start, behavior: "smooth" });
      return ok;
    } finally {
      stop();
      api.fly = false;
      api.pos = null;
      api.end = null;
      e.style.visibility = "hidden";
      flap.style.zIndex = "";
      old.forEach((a) => a.cancel());
    }
  }

  return (
    <World slug="email-gateway">
      <div className="lt-box" ref={box}>
        <div className="w-split lt-top">
          <Words p={project("email-gateway")} inside="Inside the gateway" />
          <Letter onSend={ride} stamp={stamp} />
        </div>
        <p className="lt-in">
          <span>Your message goes in here</span>
          <i aria-hidden="true" />
        </p>
        <Metro remote={remote} />
        <div className="ev" ref={env} aria-hidden="true">
          <span className="ev-back" />
          <span className="ev-flap" />
          <span className="ev-sheet" />
          <span className="ev-front" />
        </div>
      </div>
    </World>
  );
}
