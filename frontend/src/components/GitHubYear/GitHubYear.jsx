import { useMemo, useState } from "react";
import { COMMITS, SITE } from "../../data/content";
import YEAR from "../../data/github.json";
import { track } from "../../utils/api";
import { useCount, useInView } from "../../utils/motion";
import "./GitHubYear.css";

const nice = (d) => d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

// A year of public GitHub activity as digits: 0 for a quiet day, brighter 1s for busier ones.
export default function GitHubYear() {
  const [day, setDay] = useState(null);
  const [grid, near] = useInView({ live: true, threshold: 0 });
  const title = `${YEAR.total.toLocaleString("en-US")} contributions in a year`;
  const count = useCount(title);
  const months = useMemo(() => {
    const start = Date.parse(YEAR.from);
    const out = [];
    YEAR.counts.forEach((n, i) => {
      const d = new Date(start + i * 864e5);
      const key = d.toISOString().slice(0, 7);
      if (out.at(-1)?.key !== key) out.push({ key, name: d.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }).slice(0, 3), days: [] });
      out.at(-1).days.push({ d, n, i });
    });
    return out;
  }, []);
  const best = useMemo(() => Math.max(...YEAR.counts), []);
  const active = YEAR.counts.filter(Boolean).length;

  const show = (e) => {
    const i = e.target.dataset?.i;
    if (i !== undefined) setDay({ n: YEAR.counts[i], d: new Date(Date.parse(YEAR.from) + i * 864e5), i });
  };
  const top = COMMITS[0][1];

  return (
    <section className="gh" id="github" aria-labelledby="gh-title">
      <div className="w-in">
        <h2 className="gh-title" id="gh-title" ref={count}>
          {title}
        </h2>
        <p className="gh-sub">
          Every digit is a day on GitHub. A 0 is a quiet one, and the brighter the 1, the more I shipped. {active} of {YEAR.counts.length} days are ones.
        </p>
        <div className="gh-grid" ref={grid} data-run={near || undefined} onPointerMove={show} onClick={show} onPointerLeave={() => setDay(null)} role="img" aria-label={`Public GitHub contributions from ${nice(new Date(YEAR.from))} to ${nice(new Date(YEAR.to))}: ${YEAR.total} in total, active on ${active} days, busiest day ${best}.`}>
          {months.map((m) => (
            <div className="gh-row" key={m.key}>
              <span>{m.name}</span>
              {m.days.map(({ d, n, i }) => (
                <b key={i} data-i={i} data-v={n === 0 ? 0 : n < 4 ? 1 : n < 9 ? 2 : n < 18 ? 3 : 4} data-sel={day?.i == i || undefined} style={{ gridColumn: d.getUTCDate() + 1 }}>
                  {n ? 1 : 0}
                </b>
              ))}
            </div>
          ))}
        </div>
        <p className="gh-day" aria-hidden="true">
          {day ? `${nice(day.d)}: ${day.n === 0 ? "a quiet day" : `${day.n} contribution${day.n === 1 ? "" : "s"}`}` : `Busiest day: ${best} contributions. Touch any digit.`}
        </p>
        <div className="gh-low">
          <dl>
            {COMMITS.map(([name, n]) => (
              <div key={name} style={{ "--n": n / top }}>
                <dt>{name}</dt>
                <dd>{n} commits</dd>
              </div>
            ))}
          </dl>
          <a className="btn" href={SITE.github} target="_blank" rel="noopener" onClick={() => track("contact", "github")}>
            Open my GitHub
          </a>
        </div>
      </div>
    </section>
  );
}
