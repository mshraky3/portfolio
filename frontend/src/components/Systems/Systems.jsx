import { PROJECTS, PROJECT_MANAGER } from "../../data/content";
import AssemblyStage from "../Assembly/AssemblyStage";
import TechDetails from "../Assembly/TechDetails";
import { IMAGES, THUMBS } from "../../data/images";
import "./Systems.css";

const SYSTEMS = PROJECTS.filter((p) => p.group === "prod");
const SITES = PROJECTS.filter((p) => p.group === "sites");
// Two Android apps that have no page of their own on this site. Mahfazati is live on Google Play
// (public store page answered 200 with an InStock offer on 2 Nov 2026; store version 1.5.0).
const MOBILE = [
  {
    name: "SQB Android app",
    glyph: "SQB",
    text: "The whole student side of SQB as a native app on Expo SDK 57, in Arabic and English, rebuilt in October 2026 with 90 unit tests. Not yet run on a real phone.",
  },
  {
    name: "Mahfazati",
    glyph: "M",
    text: "Turns bank SMS into a monthly money report. Everything is read and calculated on the phone and the messages never leave it. Live on Google Play.",
    href: "https://play.google.com/store/apps/details?id=com.m_alshraky3.mahfazati",
  },
];
const pad = (k) => String(k).padStart(2, "0");
const hostOf = (href) => href.replace(/^https?:\/\/(www\.)?/, "");

// What a system is made of, under its scroll story: facts, stack, role, link and
// the folded technical details.
function Strip({ project: p }) {
  return (
    <div className="ch-strip">
      <div className="wrap ch-strip-in">
        <div className="ch-strip-main">
          <p className="ch-strip-summary">{p.summary}</p>
          {p.stats ? (
            <dl className="ch-stats">
              {p.stats.map((f) => (
                <div key={f.label}>
                  <dt>{f.value}</dt>
                  <dd>{f.label}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          <ul className="ch-facts">
            {p.facts.slice(0, 2).map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </div>
        <div className="ch-strip-side">
          <dl className="ch-meta">
            <div>
              <dt>Role</dt>
              <dd>{p.meta.role}</dd>
            </div>
            <div>
              <dt>Period</dt>
              <dd>{p.meta.period}</dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>{p.meta.status}</dd>
            </div>
            {/* TEMPORARY, remove by 10 Dec 2026 (see PROJECT_MANAGER in content.js) */}
            <div style={{ gridColumn: "1 / -1" }}>
              <dt>Project manager</dt>
              <dd>
                <a href={PROJECT_MANAGER.href} target="_blank" rel="noopener noreferrer">
                  {PROJECT_MANAGER.name} · LinkedIn ↗
                </a>
              </dd>
            </div>
          </dl>
          <ul className="chips" aria-label="Technologies">
            {p.stack.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          {p.href ? (
            <a className="btn btn-primary ch-link" href={p.href} target="_blank" rel="noopener noreferrer">
              Visit <span className="mono">{hostOf(p.href)}</span>
            </a>
          ) : (
            <p className="ch-private">{p.private}</p>
          )}
        </div>
        <div className="ch-strip-tech">
          <TechDetails layers={[...(p.extraTech || []), ...p.layers]} />
        </div>
      </div>
    </div>
  );
}

// Readable screens of a system. The private systems show the same code running on invented data.
function Gallery({ project: p }) {
  return (
    <section className="ch-gallery" aria-label={`${p.title} screens`}>
      <div className="wrap">
        <h3>{p.gallery.title}</h3>
        <p className="ch-gallery-note">{p.gallery.note}</p>
        <ul className="ch-gallery-grid">
          {p.gallery.items.map((g) => (
            <li key={g.image}>
              <figure>
                <img src={IMAGES[g.image]} alt={g.alt} loading="lazy" decoding="async" width="1512" height="806" />
                <figcaption>{g.caption}</figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Chapter({ project: p, index }) {
  return (
    <>
      <AssemblyStage
        id={`sys-${p.id}`}
        data={p}
        layers={p.layers}
        size="chapter"
        turn={p.turn}
        rig={p.rig}
        tech={false}
        badge={`System ${pad(index + 1)} of ${pad(SYSTEMS.length)}`}
        label={`${p.title}, built part by part`}
        intro={
          <>
            <h2 className="ch-title">{p.title}</h2>
            <p className="ch-sub">{p.subtitle}</p>
            <p className="ch-summary">{p.summary}</p>
            {p.note ? <p className="ch-note">{p.note}</p> : null}
            <p className="ch-cue">{p.cue}</p>
          </>
        }
        outroAction={
          p.href ? (
            <a className="btn btn-primary" href={p.href} target="_blank" rel="noopener noreferrer">
              Visit <span className="mono">{hostOf(p.href)}</span>
            </a>
          ) : (
            <a className="btn" href="#contact">
              Ask for a walkthrough
            </a>
          )
        }
      />
      <Strip project={p} />
      {p.gallery ? <Gallery project={p} /> : null}
    </>
  );
}

export default function Systems() {
  return (
    <>
      <section className="section systems" id="work" aria-labelledby="work-title">
        <div className="wrap">
          <div className="section-head">
            <h2 id="work-title">Everything I've built</h2>
            <p>Four systems in production, the client sites I delivered, and two Android apps.</p>
          </div>
          <ol className="sys-index">
            {SYSTEMS.map((p, i) => (
              <li key={p.id}>
                <a href={`#sys-${p.id}`}>
                  <span className="sys-thumb" aria-hidden="true">
                    <img src={THUMBS[p.id]} alt="" loading="lazy" decoding="async" width="800" height="500" />
                  </span>
                  <span className="sys-num">{pad(i + 1)} · System</span>
                  <span className="sys-name">{p.title}</span>
                  <span className="sys-sub">{p.subtitle}</span>
                  <span className="sys-more">See how it works ↓</span>
                </a>
              </li>
            ))}
            {SITES.map((p, i) => (
              <li key={p.id}>
                <a href={p.href} target="_blank" rel="noopener noreferrer">
                  <span className="sys-thumb" aria-hidden="true">
                    <img src={THUMBS[p.id]} alt="" loading="lazy" decoding="async" width="800" height="500" />
                  </span>
                  <span className="sys-num">{pad(SYSTEMS.length + i + 1)} · Client site</span>
                  <span className="sys-name">{p.title}</span>
                  <span className="sys-sub">{p.subtitle}</span>
                  <span className="sys-more">
                    Visit <span className="mono">{hostOf(p.href)}</span> ↗
                  </span>
                </a>
              </li>
            ))}
            {MOBILE.map((m, i) => (
              <li className="sys-next" key={m.name}>
                <div>
                  <span className="sys-thumb sys-thumb-empty" aria-hidden="true">
                    <span>{m.glyph}</span>
                  </span>
                  <span className="sys-num">{pad(SYSTEMS.length + SITES.length + i + 1)} · Android app</span>
                  <span className="sys-name">{m.name}</span>
                  <span className="sys-sub">{m.text}</span>
                  {m.href ? (
                    <a className="sys-more" href={m.href} target="_blank" rel="noopener noreferrer">
                      View on Google Play ↗
                    </a>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
      {SYSTEMS.map((p, i) => (
        <Chapter key={p.id} project={p} index={i} />
      ))}
    </>
  );
}
