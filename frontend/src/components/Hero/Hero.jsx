import { useEffect, useState } from "react";
import { HEADLINE, SITE, WORK } from "../../data/content";
import { digitTile } from "../../utils/digits";
import { track } from "../../utils/api";
import Portrait from "../Portrait/Portrait";
import "./Hero.css";

export default function Hero() {
  const [tile, setTile] = useState();
  useEffect(() => {
    document.fonts.ready.then(() => setTile(digitTile("#f2f2f5", { size: 480, cell: 20, min: 0.02, max: 0.32 })));
  }, []);
  const [first, last] = SITE.name.split(" ");
  return (
    <section className="hero" id="top" data-seam-zone="" aria-labelledby="hero-name">
      <div className="hero-rain" style={{ backgroundImage: tile }} aria-hidden="true" />
      <Portrait className="hero-pt" />
      <div className="hero-in">
        <h1 className="hero-name" id="hero-name">
          <span>{first}</span> <span>{last}</span>
        </h1>
        <p className="hero-line">{HEADLINE}</p>
        <p className="hero-meta">Software engineer in {SITE.city}</p>
        <div className="hero-go">
          <a className="btn btn-primary" href="#work">
            See the work
          </a>
          <a className="btn" href={SITE.resume} download="Mahmoud_Alshraky_Resume.pdf" onClick={() => track("cv", "hero")}>
            Download CV
          </a>
        </div>
        <nav className="hero-index" aria-label="Projects on this page">
          {WORK.map((p) => (
            <a key={p.slug} href={`#${p.slug}`}>
              {p.name}
            </a>
          ))}
        </nav>
      </div>
    </section>
  );
}
