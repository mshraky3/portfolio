import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Analytics } from "@vercel/analytics/react"
import { SpeedInsights } from "@vercel/speed-insights/react"
import './index.css'
import './utils/motion.js'
import App from './App.jsx'

// A file can be missing for a few seconds while a new version goes out. Load the page
// again once; if it still fails, pages/Home.jsx says so.
window.addEventListener("vite:preloadError", () => {
  try {
    if (Date.now() - Number(sessionStorage.getItem("retry") || 0) < 30000) return;
    sessionStorage.setItem("retry", String(Date.now()));
  } catch {
    return; // storage blocked: never risk a reload loop
  }
  setTimeout(() => window.location.reload(), 1500);
});

// The private job-hunt area (/hq) is only built into the development version
// (`npm run dev`). A passphrase in the browser cannot protect data that sits in
// public JavaScript files, so the production build leaves these pages out entirely:
// `import.meta.env.DEV` is a constant at build time, so the whole branch is removed.
const HQ = import.meta.env.DEV
const Tracker = HQ ? lazy(() => import('./components/Tracker/Tracker.jsx')) : null
const HqLayout = HQ ? lazy(() => import('./pages/hq/HqLayout.jsx')) : null
const TechCompanies = HQ ? lazy(() => import('./pages/hq/TechCompanies.jsx')) : null
const RankedTargets = HQ ? lazy(() => import('./pages/hq/RankedTargets.jsx')) : null
const Shortlist50km = HQ ? lazy(() => import('./pages/hq/Shortlist50km.jsx')) : null
const EmployersItJobs = HQ ? lazy(() => import('./pages/hq/EmployersItJobs.jsx')) : null
const VisitRoute = HQ ? lazy(() => import('./pages/hq/VisitRoute.jsx')) : null

// The tracker used to live behind the hash `#/hq`. Keep old bookmarks working
// by rewriting them to the real path before the router mounts.
if (window.location.hash.startsWith('#/hq')) {
  const path = window.location.hash.slice(1)
  window.history.replaceState(null, '', path)
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <Suspense fallback={null}>
        <Routes>
          {/* Private job-hunt area. The tracker keeps its own passphrase gate and
              layout, so HqLayout is a pathless layout route wrapping only the
              research pages rather than a parent of /hq itself. */}
          {HQ ? (
            <>
              <Route path="/hq" element={<Tracker />} />
              <Route element={<HqLayout />}>
                <Route path="/hq/companies" element={<TechCompanies />} />
                <Route path="/hq/targets" element={<RankedTargets />} />
                <Route path="/hq/shortlist" element={<Shortlist50km />} />
                <Route path="/hq/it-jobs" element={<EmployersItJobs />} />
                <Route path="/hq/route" element={<VisitRoute />} />
              </Route>
            </>
          ) : null}

          {/* The public site. Analytics run here only, not on the private pages. */}
          <Route
            path="*"
            element={
              <>
                <App />
                <SpeedInsights />
                <Analytics />
              </>
            }
          />
        </Routes>
      </Suspense>
    </BrowserRouter>
  </StrictMode>,
)
