import { useMemo, useState } from "react";
import { isStill, useInView, useMedia } from "../utils/motion";
import City from "./City";
import { Flaps } from "./Flaps";
import { Words, World, project } from "./World";
import Size from "./Size";
import "./Hr.css";

// Invented rows. Days are counted from today.
const ROWS = [
  ["HEALTH CARD", 4, 6],
  ["WORK PERMIT", 17, 21],
  ["CONTRACT", 9, 34],
  ["RESIDENCY", 2, 47],
  ["LICENCE", 21, 58],
  ["INSURANCE", 13, 76],
  ["CERTIFICATE", 6, 112],
];
const MAX = 90;

const stateOf = (d) => (d <= 0 ? ["EXPIRED", "red"] : d <= 30 ? ["30 DAY ALERT", "amber"] : d <= 60 ? ["60 DAY ALERT", "soft"] : d <= 90 ? ["90 DAY ALERT", "soft"] : ["VALID", undefined]);
const fmt = (date, locale) => new Intl.DateTimeFormat(locale, { day: "2-digit", month: "short", year: "numeric" }).format(date).toUpperCase().replace(/[^A-Z0-9 ]/g, "").replace(/ (AH|H)$/, "");

export function Board() {
  const [ref, seen] = useInView({ threshold: 0.2 });
  const [t, setT] = useState(0);
  const wide = useMedia("(min-width: 900px)");
  const on = seen || isStill();
  const day = useMemo(() => new Date(Date.now() + t * 864e5), [t]);
  const count = ROWS.filter((r) => r[2] - t <= 30).length;

  return (
    <div className="bd" ref={ref} data-wide={wide || undefined}>
      <div className="bd-top" aria-hidden="true">
        <Flaps text={on ? fmt(day, "en-GB") : ""} len={11} />
        {wide ? <Flaps text={on ? fmt(day, "en-GB-u-ca-islamic-umalqura") : ""} len={12} tone="dim" /> : null}
      </div>
      <div className="bd-row bd-cols" aria-hidden="true">
        <span style={{ "--n": 11 }}>Document</span>
        <span style={{ "--n": wide ? 9 : 2 }}>{wide ? "Branch" : "Br."}</span>
        <span style={{ "--n": 4 }}>Days left</span>
        {wide ? <span style={{ "--n": 12 }}>What the system does</span> : null}
      </div>
      <div aria-hidden="true">
        {ROWS.map(([doc, branch, d]) => {
          const n = d - t;
          const [label, tone] = stateOf(n);
          const br = String(branch).padStart(2, "0");
          return (
            <div className="bd-row" key={doc}>
              <Flaps text={on ? doc : ""} len={11} />
              <Flaps text={on ? (wide ? `BRANCH ${br}` : br) : ""} len={wide ? 9 : 2} />
              <Flaps text={on ? (n <= 0 && !wide ? "LATE" : String(Math.max(0, n))) : ""} len={4} end tone={tone} />
              {wide ? <Flaps text={on ? label : ""} len={12} tone={tone} /> : null}
            </div>
          );
        })}
      </div>
      <label className="bd-time">
        <span>{t === 0 ? "Today. Move the days forward." : `${t} days from now, ${count} of ${ROWS.length} need action.`}</span>
        <input type="range" min="0" max={MAX} value={t} onChange={(e) => setT(Number(e.target.value))} aria-valuetext={`${t} days from now, ${count} of ${ROWS.length} documents need action`} style={{ "--p": `${(t / MAX) * 100}%` }} />
      </label>
      <p className="bd-note">Invented documents. The real board belongs to the company.</p>
    </div>
  );
}

// Every part of the system, and the jobs in the city that use it
const PARTS = [
  ["Employee files", "docs move letter"], ["Documents and expiry dates", "docs move"], ["Alerts at 90, 60 and 30 days", "docs"], ["Branch licences", "docs"],
  ["Payroll windows", "pay"], ["Absence", "pay"], ["Buses and drivers", "bus"], ["Bus documents", "bus docs"], ["Students on each bus", "bus"],
  ["Student files", "year bus"], ["Academic years and terms", "year"], ["Yearly review", "year"], ["Rollover to a new year", "year"],
  ["Experience letters", "letter"], ["Requests and approvals", "letter move"], ["PDF files", "letter"], ["Archive", "move year"], ["Reports", "pay year"],
  ["Excel import", ""], ["Notifications", "docs letter pay"], ["Audit log", "move letter"], ["Tasks", "year"], ["Achievements", ""], ["Suggestions", ""], ["One-time sign-in codes", ""], ["Hijri and Gregorian dates", "docs year"],
];

function Company() {
  const [job, setJob] = useState("pay");
  return (
    <>
      <City onJob={setJob} />
      <Size slug="hr" />
      <ul className="hr-parts" aria-label="Parts of the system">
        {PARTS.map(([name, jobs]) => (
          <li key={name} data-on={jobs.split(" ").includes(job) || undefined}>
            {name}
          </li>
        ))}
        <li className="hr-all">26 parts in all. These do this job.</li>
      </ul>
    </>
  );
}

export function HrStage() {
  return (
    <>
      <Company />
      <h2 className="pj-h hr-board">The board behind the alerts</h2>
      <p className="pj-p">Every document is a countdown. Move the days forward and watch what the system would do.</p>
      <Board />
    </>
  );
}

export default function Hr() {
  return (
    <World slug="hr">
      <div className="hr-head">
        <Words p={project("hr")} inside="Inside the HR platform" />
      </div>
      <Company />
    </World>
  );
}
