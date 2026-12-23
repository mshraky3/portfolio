import { useEffect, useState } from "react";
import law from "../assets/screens/law-tall.webp";
import erth from "../assets/screens/erth-tall.webp";
import { isStill, useInView } from "../utils/motion";
import { track } from "../utils/api";
import { Words, World, project } from "./World";
import "./Clients.css";

const SHOT = { law, erth };

// Each client gets a magazine cover in their own colours. The page inside it scrolls.
function Cover({ site, wait }) {
  const [run, setRun] = useState(false);
  const [ref, seen] = useInView({ threshold: 0.5 });
  useEffect(() => {
    if (!seen || isStill()) return undefined;
    const t = setTimeout(() => setRun(true), wait);
    return () => clearTimeout(t);
  }, [seen, wait]);
  const tilt = (e) => {
    if (e.pointerType !== "mouse" || isStill()) return;
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--rx", `${((r.top + r.height / 2 - e.clientY) / r.height) * 9}deg`);
    e.currentTarget.style.setProperty("--ry", `${((e.clientX - r.left - r.width / 2) / r.width) * 11}deg`);
  };
  const rest = (e) => {
    e.currentTarget.style.removeProperty("--rx");
    e.currentTarget.style.removeProperty("--ry");
  };
  return (
    <article className={`cv cv-${site.id}`} ref={ref} onPointerMove={tilt} onPointerLeave={rest}>
      <header>
        <h3>{site.name}</h3>
        <p>
          {site.kind}, {site.period}
        </p>
      </header>
      <div className="cv-body">
        <button type="button" className="cv-shot" data-run={run || undefined} aria-pressed={run} aria-label={run ? `Send the ${site.name} page back to the top` : `Scroll the ${site.name} page`} onClick={() => setRun((v) => !v)}>
          <img src={SHOT[site.id]} alt="" width="600" height="4000" loading="lazy" decoding="async" />
          <span>{run ? "Back to top" : "Scroll it"}</span>
        </button>
        <ul>
          {site.lines.map((l) => (
            <li key={l}>{l}</li>
          ))}
          <li>
            <a href={site.href} target="_blank" rel="noopener" onClick={() => track("project", site.id)}>
              {site.host}
            </a>
          </li>
        </ul>
      </div>
    </article>
  );
}

export function Covers() {
  const [ref, seen] = useInView({ threshold: 0.2 });
  return (
    <div className="cvs" ref={ref} data-on={seen || undefined}>
      {project("client-sites").sites.map((s, i) => (
        <Cover key={s.id} site={s} wait={900 + i * 1600} />
      ))}
    </div>
  );
}

export default function Clients() {
  return (
    <World slug="client-sites">
      <Words p={project("client-sites")} inside="Inside the client work" />
      <Covers />
    </World>
  );
}
