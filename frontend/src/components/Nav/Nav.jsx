import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { SITE } from "../../data/content";
import { SeamLink } from "../Seam/Seam";
import "./Nav.css";

const LINKS = [
  ["work", "Work"],
  ["github", "GitHub"],
  ["journey", "Journey"],
  ["contact", "Contact"],
];

// One black pill: at the top on wide screens, under the thumb on phones.
export default function Nav() {
  const home = useLocation().pathname === "/";
  const [away, setAway] = useState(false);
  const [now, setNow] = useState("");

  useEffect(() => {
    const f = () => {
      setAway(window.scrollY > window.innerHeight * 0.55);
      if (!home) return undefined;
      const mid = window.innerHeight * 0.45;
      // The letter to me sits inside the work, so it only counts while it is on screen
      const letter = document.getElementById("contact")?.getBoundingClientRect();
      if (letter && letter.top < mid && letter.bottom > mid) return setNow("contact");
      const hit = LINKS.map(([id]) => id).filter((id) => id !== "contact" && (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) < mid);
      return setNow(hit.at(-1) || "");
    };
    f();
    window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, [home]);

  return (
    <header className="nav" data-home={home || undefined} data-away={away || !home || undefined}>
      <SeamLink className="nav-me" to="/" onClick={(e) => home && (e.preventDefault(), window.scrollTo({ top: 0 }))}>
        {SITE.name}
      </SeamLink>
      <nav aria-label="Main">
        {LINKS.map(([id, label]) =>
          home ? (
            <a key={id} href={`#${id}`} aria-current={now === id || undefined}>
              {label}
            </a>
          ) : (
            <SeamLink key={id} to={`/#${id}`}>
              {label}
            </SeamLink>
          ),
        )}
      </nav>
    </header>
  );
}
