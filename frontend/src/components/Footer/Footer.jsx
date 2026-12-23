import { useEffect, useState } from "react";
import { SITE } from "../../data/content";
import { digitTile } from "../../utils/digits";
import { track } from "../../utils/api";
import { SeamLink } from "../Seam/Seam";
import "./Footer.css";

const WAYS = [
  ["whatsapp", "WhatsApp", SITE.whatsapp],
  ["mail", "Email", `mailto:${SITE.email}`],
  ["linkedin", "LinkedIn", SITE.linkedin],
  ["github", "GitHub", SITE.github],
];

export default function Footer() {
  const [tile, setTile] = useState();
  useEffect(() => {
    document.fonts.ready.then(() => setTile(digitTile("#f2f2f5", { size: 240, cell: 9, min: 0.55, max: 1 })));
  }, []);
  const toLetter = (e) => {
    const letter = document.getElementById("contact");
    if (!letter) return; // another page: turn to the home page first
    e.preventDefault();
    letter.scrollIntoView({ block: "center" });
  };
  return (
    <footer className="ft">
      <nav className="w-in ft-ways" aria-label="Ways to reach me">
        <SeamLink to="/#contact" onClick={toLetter}>
          Write to me
        </SeamLink>
        {WAYS.map(([id, name, href]) => (
          <a key={id} href={href} target={id === "mail" ? undefined : "_blank"} rel="noreferrer" onClick={() => track("contact", id)}>
            {name}
          </a>
        ))}
      </nav>
      <p className="ft-name" aria-hidden="true">
        <span style={{ backgroundImage: tile }} data-ready={tile ? "" : undefined}>
          Mahmoud
        </span>
        <span>Alshraky</span>
      </p>
      <p className="w-in ft-low">
        <span>
          {new Date().getFullYear()} {SITE.name}
        </span>
        <a href="#top">Back to top</a>
      </p>
    </footer>
  );
}
