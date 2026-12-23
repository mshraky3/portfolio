import { lazy, Suspense, useEffect } from "react";
import { TITLE } from "../data/content";
import Hero from "../components/Hero/Hero";

const load = import("./Rest"); // starts at once, beside the first screen
const Rest = lazy(() => load);

export default function Home() {
  useEffect(() => {
    document.title = TITLE;
  }, []);
  return (
    <main id="main">
      <Hero />
      <Suspense fallback={<div id="work" style={{ minHeight: "100vh" }} />}>
        <Rest />
      </Suspense>
    </main>
  );
}
