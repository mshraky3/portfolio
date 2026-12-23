import { useEffect } from "react";
import { WORK } from "../data/content";
import { SeamLink } from "../components/Seam/Seam";
import Portrait from "../components/Portrait/Portrait";
import "./NotFound.css";

export default function NotFound() {
  useEffect(() => {
    document.title = "Page not found | Mahmoud Alshraky";
  }, []);
  return (
    <main id="main" className="nf">
      <Portrait interactive={false} className="nf-pt" />
      <div>
        <h1>This half does not exist</h1>
        <p>The address may be old, or mistyped. Everything that does exist is one step away.</p>
        <ul>
          <li>
            <SeamLink to="/">Home</SeamLink>
          </li>
          {WORK.map((p) => (
            <li key={p.slug}>
              <SeamLink to={`/work/${p.slug}`}>{p.name}</SeamLink>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
