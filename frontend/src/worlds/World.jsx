import { WORK } from "../data/content";
import { SeamLink } from "../components/Seam/Seam";
import { track } from "../utils/api";
import "./worlds.css";

export const project = (slug) => WORK.find((p) => p.slug === slug);

// The words every world shares on the home page: name, one line, two ways in.
export function Words({ p, children, inside = `Inside ${p.name}` }) {
  return (
    <div className="w-words">
      <h2 className="w-name" id={`${p.slug}-name`}>
        {p.name}
      </h2>
      {children}
      <p className="w-line">{p.line}</p>
      <div className="w-go">
        <SeamLink className="w-btn" to={`/work/${p.slug}`}>
          {inside}
        </SeamLink>
        {p.href ? (
          <a className="w-btn" data-quiet="" href={p.href} target="_blank" rel="noopener" onClick={() => track("project", p.slug)}>
            {p.hrefLabel}
          </a>
        ) : null}
      </div>
    </div>
  );
}

export function World({ slug, children, className = "" }) {
  return (
    <section className={`w w-${slug} ${className}`} id={slug} aria-labelledby={`${slug}-name`}>
      <div className="w-in">{children}</div>
    </section>
  );
}
