import { useEffect, useRef } from "react";
import { useParams } from "react-router-dom";
import { SITE, WORK } from "../data/content";
import { SeamLink } from "../components/Seam/Seam";
import { track } from "../utils/api";
import { useSqbStats } from "../worlds/Sqb";
import NotFound from "./NotFound";
import { MORE, STAGE } from "./extras";
import "../worlds/worlds.css";
import "./Project.css";

function Stat({ s, live }) {
  return (
    <div>
      <dt>{s.live ? live[s.live].toLocaleString("en-US") : s.value}</dt>
      <dd>
        {s.label}
        <small>{s.source}</small>
      </dd>
    </div>
  );
}

function Page({ p, next }) {
  const live = useSqbStats();
  const Stage = STAGE[p.slug];
  const More = MORE[p.slug];
  const head = useRef(null);
  useEffect(() => {
    document.title = `${p.name} | ${SITE.name}`;
    head.current?.focus({ preventScroll: true });
    track("project", `page:${p.slug}`);
  }, [p]);

  return (
    <main id="main" className="pj">
      <div className={`w w-${p.slug}`}>
        <div className="w-in pj-top">
          <h1 className="w-name" ref={head} tabIndex={-1}>
            {p.name}
          </h1>
          {p.native ? (
            <p className="mz-native" lang="ar" dir="rtl">
              {p.native}
            </p>
          ) : null}
          <div className="pj-intro">
            <p className="w-line">{p.line}</p>
            <div>
              <p className="pj-p">{p.summary}</p>
              <dl className="pj-meta">
                <div>
                  <dt>My part</dt>
                  <dd>{p.role}</dd>
                </div>
                <div>
                  <dt>When</dt>
                  <dd>{p.period}</dd>
                </div>
                <div>
                  <dt>Now</dt>
                  <dd>{p.status}</dd>
                </div>
              </dl>
              {p.href || p.code ? (
                <div className="w-go">
                  {p.href ? (
                    <a className="w-btn" href={p.href} target="_blank" rel="noopener">
                      {p.hrefLabel}
                    </a>
                  ) : null}
                  {p.code ? (
                    <a className="w-btn" data-quiet="" href={p.code} target="_blank" rel="noopener">
                      Read the code
                    </a>
                  ) : null}
                </div>
              ) : null}
              {p.privateNote ? <p className="pj-p pj-private">{p.privateNote}</p> : null}
            </div>
          </div>
          <div className={`pj-stage pj-stage-${p.slug}`}>
            <Stage />
          </div>
          {p.stats.length ? (
            <dl className="pj-stats">
              {p.stats.map((s) => (
                <Stat key={s.label} s={s} live={live} />
              ))}
            </dl>
          ) : null}
          {More ? (
            <div className="pj-more">
              <More />
            </div>
          ) : null}
        </div>
      </div>

      <div className="pj-think">
        <div className="w-in">
          <h2 className="pj-h">Why it works this way</h2>
          <ul className="pj-why">
            {p.decisions.map((d) => (
              <li key={d.title}>
                <h3>{d.title}</h3>
                <p>{d.text}</p>
              </li>
            ))}
          </ul>
          {p.broke ? (
            <div className="pj-broke">
              <p>What broke</p>
              <h2>{p.broke.title}</h2>
              <div>
                <p>{p.broke.text}</p>
                <small>{p.broke.source}</small>
              </div>
            </div>
          ) : null}
          <p className="pj-stack">
            Built with {p.stack.slice(0, -1).join(", ")} and {p.stack.at(-1)}.
          </p>
        </div>
      </div>

      <SeamLink className={`pj-next w w-${next.slug}`} to={`/work/${next.slug}`}>
        <span className="w-in">
          <span>Next project</span>
          <strong className="w-name">{next.name}</strong>
          <span className="w-line">{next.line}</span>
        </span>
      </SeamLink>
    </main>
  );
}

export default function Project() {
  const { slug } = useParams();
  const i = WORK.findIndex((p) => p.slug === slug);
  if (i < 0) return <NotFound />;
  return <Page key={slug} p={WORK[i]} next={WORK[(i + 1) % WORK.length]} />;
}
