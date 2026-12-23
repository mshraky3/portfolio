import { useEffect, useMemo, useState } from "react";
import me from "../assets/me/me-560.webp";
import { digitTile } from "../utils/digits";
import { seeded } from "../utils/canvas";
import { isStill, useInView } from "../utils/motion";
import { Words, World, project } from "./World";
import "./Booth.css";

// A code that looks like a QR code and is not one, so nobody tries to pay it.
function FakeCode() {
  const d = useMemo(() => {
    const r = seeded(99);
    let out = "";
    for (let y = 0; y < 25; y++)
      for (let x = 0; x < 25; x++) {
        const eye = [[0, 0], [18, 0], [0, 18]].find(([a, b]) => x >= a && x < a + 7 && y >= b && y < b + 7);
        const edge = [[7, 0], [0, 7], [17, 0], [18, 7], [0, 17], [7, 18]].some(([a, b]) => (a === 7 || a === 17 ? x === a : x >= a && x < a + 8) && (a === 7 || a === 17 ? y >= b && y < b + 8 : y === b));
        let on = r() < 0.5;
        if (edge) on = false;
        if (eye) {
          const [i, j] = [x - eye[0], y - eye[1]];
          on = i === 0 || i === 6 || j === 0 || j === 6 || (i > 1 && i < 5 && j > 1 && j < 5);
        }
        if (on) out += `M${x} ${y}h1v1h-1z`;
      }
    return out;
  }, []);
  return (
    <svg viewBox="-2 -2 29 29" className="bo-code" aria-hidden="true">
      <rect x="-2" y="-2" width="29" height="29" fill="#fff" />
      <path d={d} fill="#111" />
    </svg>
  );
}

const STEPS = [
  ["locked", "The screen is locked"],
  ["paid", "The payment is confirmed"],
  ["shoot", "The camera session starts"],
  ["done", "The session ends, and it locks again"],
];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function BoothStage() {
  const [ref, seen] = useInView({ threshold: 0.35 });
  const [step, setStep] = useState(isStill() ? "done" : "locked");
  const [count, setCount] = useState(0);
  const [shots, setShots] = useState(isStill() ? 4 : 0);
  const [run, setRun] = useState(0);
  const tile = useMemo(() => digitTile("#ffffff", { size: 220, cell: 7, min: 0.35, max: 1 }), []);

  useEffect(() => {
    if (!run) return undefined;
    let dead = false;
    (async () => {
      setShots(0);
      setStep("paid");
      await wait(isStill() ? 0 : 1300);
      if (dead) return;
      setStep("shoot");
      for (let s = 1; s <= 4; s++) {
        for (let c = 3; c > 0 && s === 1; c--) {
          setCount(c);
          await wait(isStill() ? 0 : 620);
          if (dead) return;
        }
        setCount(0);
        setShots(s);
        await wait(isStill() ? 0 : 720);
        if (dead) return;
      }
      setStep("done");
    })();
    return () => {
      dead = true;
    };
  }, [run]);

  // Plays once by itself when it comes into view
  useEffect(() => {
    if (!seen || isStill()) return undefined;
    const t = setTimeout(() => setRun((r) => r || 1), 2600);
    return () => clearTimeout(t);
  }, [seen]);

  const at = STEPS.findIndex(([id]) => id === step);
  return (
    <div className="bo" ref={ref} data-step={step} data-open={seen || isStill() || undefined}>
      <div className="bo-box">
        <div className="bo-screen">
          <div className="bo-lock" aria-hidden={step === "shoot" || undefined}>
            <p>{step === "paid" ? "Paid" : "Scan to pay"}</p>
            <div className="bo-qr">
              <FakeCode />
              <span aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <path d="M4 13l5 5L20 6" />
                </svg>
              </span>
            </div>
            <p>18 SAR</p>
          </div>
          <div className="bo-cam" aria-hidden="true">
            <img src={me} alt="" width="560" height="713" loading="lazy" />
            {count ? <b key={count}>{count}</b> : null}
            {shots ? <i key={shots} /> : null}
          </div>
        </div>
        <button type="button" className="w-btn" onClick={() => setRun((r) => r + 1)} disabled={step === "paid" || step === "shoot"}>
          {step === "locked" ? "Pretend to pay" : "Pay again"}
        </button>
        <div className="bo-slot" aria-hidden="true" />
      </div>
      <div className="bo-out">
        <div className="bo-strip" data-n={shots} role="img" aria-label="A strip of four photos of Mahmoud: plain, in zeros and ones, in magenta, and as print dots" style={{ "--tile": tile }}>
          {["plain", "bits", "duo", "dots"].map((k, i) => (
            <span key={k} className={`bo-shot bo-${k}`} data-on={shots > i || undefined}>
              <img src={me} alt="" width="560" height="713" loading="lazy" />
            </span>
          ))}
          <em>Mahmoud was here</em>
        </div>
      </div>
      <ol className="bo-steps">
        {STEPS.map(([id, text], i) => (
          <li key={id} data-on={i <= at || undefined}>
            {text}
          </li>
        ))}
      </ol>
      <div className="bo-curtain" aria-hidden="true">
        <span />
        <span />
      </div>
    </div>
  );
}

export default function Booth() {
  return (
    <World slug="photo-booth">
      <div className="bo-lay">
        <Words p={project("photo-booth")} inside="Inside the booth" />
        <BoothStage />
      </div>
    </World>
  );
}
