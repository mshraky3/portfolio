import { lazy, Suspense, useEffect } from "react";
import { Route, Routes } from "react-router-dom";
import Nav from "./components/Nav/Nav";
import Footer from "./components/Footer/Footer";
import { ScrollKeeper, SeamProvider } from "./components/Seam/Seam";
import Home from "./pages/Home";
import NotFound from "./pages/NotFound";
import { trackVisit } from "./utils/api";

const Project = lazy(() => import("./pages/Project"));

// All <head> metadata of each route is written into its own HTML file at build time
// from src/data/content.js (vite.config.js). The pages only set the tab title.
export default function App() {
  useEffect(() => {
    trackVisit();
    // Warm the project pages once the home page has settled, so a page turn never waits.
    const t = setTimeout(() => import("./pages/Project"), 2500);
    return () => clearTimeout(t);
  }, []);
  return (
    <SeamProvider>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Nav />
      <ScrollKeeper />
      <Suspense fallback={<main id="main" style={{ minHeight: "100vh" }} />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/work/:slug" element={<Project />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      <Footer />
    </SeamProvider>
  );
}
