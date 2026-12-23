import { useEffect, useState } from "react";
import { PHONE, isStill, useInView, useMedia } from "../utils/motion";
import { Words, World, project } from "./World";
import "./Mahfazati.css";

// Invented messages, written the way Saudi banks word them.
const MESSAGES = [
  { sms: "Salary deposit: SAR 8,400.00 to account *4417", row: ["Salary", 8400] },
  { sms: "Purchase: SAR 236.50 at AL WADI MARKET, card *4417", row: ["Groceries", -236.5] },
  { sms: "Your login code is 4821. Do not share it with anyone.", skip: "A code, not a payment. Skipped." },
  { sms: "Bill payment: SAR 174.00, ELECTRICITY", row: ["Electricity", -174] },
  { sms: "Purchase: SAR 18.00 at DATE & BEAN CAFE, card *4417", row: ["Coffee", -18] },
  { sms: "Win a car! 50% off, up to SAR 500. This weekend only.", skip: "An offer, not a payment. Skipped." },
  { sms: "Outgoing transfer: SAR 1,500.00, RENT BUILDING 12", row: ["Rent", -1500] },
];
const money = (n) => `${n > 0 ? "+" : "\u2212"}${Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2 })}`;
const left = MESSAGES.reduce((a, m) => a + (m.row?.[1] || 0), 0);
const DAYS = 17;
const BARS = "110100100001101001101100010010001101011001000110100011000101100100";

function Paper({ upto, done }) {
  return (
    <div className="rc-paper">
      <p className="rc-head">
        <span lang="ar" dir="rtl">
          محفظتي
        </span>
        Your month so far
      </p>
      <dl>
        {MESSAGES.slice(0, upto).map((m) =>
          m.row ? (
            <div key={m.sms}>
              <dt>{m.row[0]}</dt>
              <dd>{money(m.row[1])}</dd>
            </div>
          ) : null,
        )}
        {done ? (
          <>
            <div className="rc-total">
              <dt>Left this month</dt>
              <dd>{left.toLocaleString("en-US", { minimumFractionDigits: 2 })}</dd>
            </div>
            <div className="rc-safe">
              <dt>Safe to spend today</dt>
              <dd>
                <small>SAR</small> {Math.floor(left / DAYS)}
              </dd>
            </div>
            <div className="rc-zero">
              <dt>Messages sent to a server</dt>
              <dd>0</dd>
            </div>
          </>
        ) : null}
      </dl>
      {done ? (
        <div className="rc-bars" aria-hidden="true">
          {[...BARS].map((b, i) => (
            <i key={i} data-b={b} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function Receipt() {
  const [ref, seen] = useInView({ threshold: 0.3 });
  const [step, setStep] = useState(isStill() ? MESSAGES.length : 0);
  const [plane, setPlane] = useState(false);
  const phone = useMedia(PHONE);
  const done = step >= MESSAGES.length;

  useEffect(() => {
    if (!seen || done) return undefined;
    const t = setTimeout(() => setStep((s) => s + 1), (step === 0 ? 700 : MESSAGES[step].skip ? 1250 : 850) * (phone ? 0.5 : 1));
    return () => clearTimeout(t);
  }, [seen, step, done, phone]);

  const now = MESSAGES[Math.min(step, MESSAGES.length - 1)];
  return (
    <div className="rc" ref={ref}>
      <div className="rc-bar">
        <span>{plane ? "Airplane mode is on. Still works." : "Reading bank messages on the phone"}</span>
        <button
          type="button"
          className="rc-plane"
          aria-pressed={plane}
          onClick={() => {
            setPlane((v) => !v);
            setStep(isStill() ? MESSAGES.length : 0);
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5Z" fill="currentColor" />
          </svg>
          Airplane mode
        </button>
      </div>

      <div className="rc-sms" data-skip={(!done && now.skip) || undefined} key={done ? "done" : step}>
        {done ? (
          <>
            <p>Seven messages in, five payments found, two ignored.</p>
            <button type="button" onClick={() => setStep(0)}>
              Print it again
            </button>
          </>
        ) : (
          <>
            <p>{now.sms}</p>
            <small>{now.skip || "Bank message"}</small>
          </>
        )}
      </div>

      <div className="rc-slot" aria-hidden="true" />
      <div className="rc-roll">
        <div className="rc-size" aria-hidden="true">
          <Paper upto={MESSAGES.length} done />
        </div>
        <Paper upto={step} done={done} />
      </div>
    </div>
  );
}

export default function Mahfazati() {
  return (
    <World slug="mahfazati">
      <div className="w-split">
        <Words p={project("mahfazati")}>
          <p className="mz-native" lang="ar" dir="rtl">
            محفظتي
          </p>
        </Words>
        <Receipt />
      </div>
    </World>
  );
}
