import { useEffect, useRef } from "react";
import FACE from "../data/face.json";
import { isStill } from "../utils/motion";
import { Words, World, project } from "./World";
import "./Neuro.css";

const pts = (flat) => Array.from({ length: flat.length / 3 }, (_, i) => flat.slice(i * 3, i * 3 + 3));
const P = pts(FACE.face);
const CX = 505;
const CY = 312;
const CZ = 60;
const SPAN = 400;
const TURN = 0.35; // I look to the side in the photo; this turns the face to the front
const ease = (t) => 1 - (1 - t) ** 3;

// The 478 points the tracker finds on my own photo, in 3D. They start as stars, gather
// into the face, and the face turns with the pointer (or a sideways drag).
export function FaceStars() {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current;
    const ctx = cv.getContext("2d");
    const still = isStill();
    const from = P.map(() => [Math.random() * 2.6 - 1.3, Math.random() * 2 - 1, Math.random()]);
    const dust = Array.from({ length: 90 }, () => [Math.random(), Math.random(), Math.random()]);
    const hold = P.map(() => Math.random() * 0.45);
    let w = 0;
    let h = 0;
    let raf = 0;
    let on = false;
    let t0 = 0;
    let yaw = 0;
    let pitch = 0;
    let aim = null;

    const size = () => {
      const d = Math.min(2, window.devicePixelRatio || 1);
      w = cv.clientWidth;
      h = cv.clientHeight;
      cv.width = w * d;
      cv.height = h * d;
      ctx.setTransform(d, 0, 0, d, 0, 0);
    };

    const gap = window.matchMedia("(max-width: 760px)").matches ? 30 : 0; // phones: 30 frames a second
    let last = 0;
    const draw = (now) => {
      if (raf && now - last < gap) {
        raf = requestAnimationFrame(draw);
        return;
      }
      const step = gap ? 0.115 : 0.06; // the same speed at half the frames
      last = now;
      if (on && !t0) t0 = now;
      const age = still ? 9 : t0 ? (now - t0) / 1900 : 0;
      const sway = still ? TURN : TURN + Math.sin(now / 2600) * 0.26;
      const [ay, ap] = aim || [sway, still ? 0 : Math.sin(now / 3900) * 0.1];
      yaw += (ay - yaw) * (still ? 1 : step);
      pitch += (ap - pitch) * (still ? 1 : step);
      const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
      const s = Math.min(w / SPAN, h / SPAN) * 0.98;

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#fff";
      for (const [x, y, z] of dust) {
        ctx.globalAlpha = 0.12 + z * 0.4;
        ctx.fillRect(x * w - yaw * z * 30, y * h, 1 + z, 1 + z);
      }

      const q = P.map(([px, py, pz], i) => {
        let x = px - CX;
        let y = py - CY;
        let z = pz - CZ;
        const x1 = x * cy - z * sy;
        const z1 = x * sy + z * cy;
        const y1 = y * cp - z1 * sp;
        z = y * sp + z1 * cp;
        const f = 900 / (900 + z);
        const k = ease(Math.min(1, Math.max(0, (age - hold[i]) / 0.55)));
        x = w / 2 + x1 * s * f;
        y = h / 2 + y1 * s * f;
        const fx = w / 2 + (from[i][0] * w) / 2;
        const fy = h / 2 + (from[i][1] * h) / 2;
        return [fx + (x - fx) * k, fy + (y - fy) * k, z, k];
      });

      const web = Math.min(1, Math.max(0, (age - 0.75) / 0.5));
      if (web) {
        const lines = (list, color, a, lw) => {
          ctx.strokeStyle = color;
          ctx.globalAlpha = a * web;
          ctx.lineWidth = lw;
          ctx.beginPath();
          for (let i = 0; i < list.length; i += 2) {
            const [a1, b1] = [q[list[i]], q[list[i + 1]]];
            ctx.moveTo(a1[0], a1[1]);
            ctx.lineTo(b1[0], b1[1]);
          }
          ctx.stroke();
        };
        lines(FACE.mesh, "#c147e9", 0.34, 0.7);
        lines(FACE.lines, "#eeb0ff", 0.95, 1.5);
      }
      ctx.fillStyle = "#fff";
      for (const [x, y, z, k] of q) {
        ctx.globalAlpha = 0.35 + 0.65 * k * Math.min(1, Math.max(0.25, 0.75 - z / 260));
        const r = Math.max(0.8, 1.5 - z / 220) * Math.max(0.8, s * 0.95);
        ctx.beginPath();
        ctx.arc(x, y, r, 0, 7);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      raf = on && !still ? requestAnimationFrame(draw) : 0;
    };

    size();
    const ro = new ResizeObserver(() => {
      size();
      if (!raf) requestAnimationFrame(draw);
    });
    ro.observe(cv);
    const io = new IntersectionObserver(
      (all) => {
      const e = all.at(-1); // the latest: several arrive together on a busy phone
        on = e.isIntersecting;
        if (on && !raf) raf = requestAnimationFrame(draw);
      },
      { threshold: 0.3 },
    );
    io.observe(cv);
    const move = (e) => {
      const r = cv.getBoundingClientRect();
      aim = [TURN + ((e.clientX - r.left) / r.width - 0.5) * 1.5, ((e.clientY - r.top) / r.height - 0.5) * -0.5];
    };
    const leave = () => (aim = null);
    cv.addEventListener("pointermove", move);
    cv.addEventListener("pointerleave", leave);
    cv.addEventListener("pointercancel", leave);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      cv.removeEventListener("pointermove", move);
      cv.removeEventListener("pointerleave", leave);
      cv.removeEventListener("pointercancel", leave);
    };
  }, []);
  return <canvas className="nl-face" ref={ref} role="img" aria-label="478 points of light forming my face, found by the same tracker NeuroLink uses" />;
}

export default function Neuro() {
  return (
    <World slug="neurolink">
      <div className="w-split nl">
        <div className="nl-stage">
          <FaceStars />
          <p className="w-soft">My own face, as NeuroLink sees it: 478 points. Drag to turn it.</p>
        </div>
        <Words p={project("neurolink")}>
          <p className="nl-note w-soft">A prototype, not a medical device.</p>
        </Words>
      </div>
    </World>
  );
}
