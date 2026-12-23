import { JOURNEY, SITE, SKILLS } from "../../data/content";
import "./Journey.css";

const COLOR = ["#f2f2f5", "#c147e9", "#eeb0ff", "#8f8f9e", "#ffffff"];
const X = (lane) => 12 + lane * 20;
const Y = 15;

// My path as `git log --graph`: main runs through, each project branches off when it
// began, stays open while it still runs, and graduation is not merged yet.
function Rail({ row, i }) {
  const open = (lane) => JOURNEY.findIndex((r, k) => k > 0 && r.lane === lane && r.start);
  const through = [1, 2, 3, 4].filter((l) => open(l) > i && i > 0);
  const starts = row.start || row.stub;
  const x = X(row.lane);
  const last = i === JOURNEY.length - 1;
  return (
    <svg className="jr-rail" width="104" aria-hidden="true">
      <line x1={X(0)} x2={X(0)} y1={i === 0 ? Y : 0} y2={last ? 62 : "100%"} stroke={COLOR[0]} strokeWidth="3" strokeDasharray={row.future ? "4 7" : undefined} />
      {through.map((l) => (l === row.lane && !row.stub ? null : <line key={l} x1={X(l)} x2={X(l)} y1="0" y2="100%" stroke={COLOR[l]} strokeWidth="3" />))}
      {row.lane && !row.stub ? <line x1={x} x2={x} y1="0" y2={starts ? Y : "100%"} stroke={COLOR[row.lane]} strokeWidth="3" /> : null}
      {starts ? <path d={`M${x} ${Y} C ${x} 42, ${X(0)} 32, ${X(0)} 60`} stroke={COLOR[row.lane]} strokeWidth="3" fill="none" /> : null}
      <circle cx={x} cy={Y} r="7.5" fill={row.future ? "#0a0a0c" : COLOR[row.lane]} stroke={row.future ? COLOR[0] : "#0a0a0c"} strokeWidth="3" />
    </svg>
  );
}

export default function Journey() {
  return (
    <section className="jr" id="journey" aria-labelledby="jr-title">
      <div className="w-in jr-in">
        <div className="jr-side">
          <h2 className="gh-title" id="jr-title">
            Two years, four things still running
          </h2>
          <p className="gh-sub">I build the whole system, from the database to the screen, and I stay after launch. I speak Arabic and English, and I am open to full-time and freelance work.</p>
          <dl>
            {SKILLS.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <a className="btn" href={SITE.resume} download="Mahmoud_Alshraky_Resume.pdf">
            Download CV
          </a>
        </div>
        <ol>
          <li className="jr-run" aria-hidden="true" />
          {JOURNEY.map((row, i) => (
            <li key={row.title} data-future={row.future || undefined}>
              <Rail row={row} i={i} />
              <div>
                <time>{row.date}</time>
                <h3>{row.title}</h3>
                <p>{row.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
