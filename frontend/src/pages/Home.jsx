import { Component, lazy, Suspense, useEffect } from "react";
import { TITLE } from "../data/content";
import Hero from "../components/Hero/Hero";

const load = import("./Rest"); // starts at once, beside the first screen
const Rest = lazy(() => load);

// Keeps the first screen if the rest cannot be downloaded
class Rescue extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div id="work" className="rescue">
        <p>The rest of the page did not load. Check your connection.</p>
        <button className="btn" type="button" onClick={() => window.location.reload()}>
          Load it again
        </button>
      </div>
    );
  }
}

export default function Home() {
  useEffect(() => {
    document.title = TITLE;
  }, []);
  return (
    <main id="main">
      <Hero />
      <Rescue>
        <Suspense fallback={<div id="work" style={{ minHeight: "100vh" }} />}>
          <Rest />
        </Suspense>
      </Rescue>
    </main>
  );
}
