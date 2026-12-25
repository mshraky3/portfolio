import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef } from "react";
import { useLocation, useNavigate, useNavigationType } from "react-router-dom";
import { digitTile } from "../../utils/digits";
import { isStill } from "../../utils/motion";
import "./Seam.css";

const Ctx = createContext(null);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// The page turn: the hero's seam sweeps across the screen, leaves digits behind it,
// and uncovers the next page on its second pass.
export function SeamProvider({ children }) {
  const el = useRef(null);
  const busy = useRef(false);
  const navigate = useNavigate();

  const go = useCallback(
    async (to) => {
      if (busy.current) return;
      if (isStill() || !el.current?.animate) return navigate(to);
      busy.current = true;
      const s = el.current;
      s.style.backgroundImage = digitTile("#f2f2f5", { max: 0.75 });
      s.style.visibility = "visible";
      try {
        await s.animate([{ transform: "translateX(-101%)" }, { transform: "none" }], { duration: 380, easing: "cubic-bezier(.6,0,.4,1)", fill: "forwards" }).finished;
        // The project pages are their own download: never uncover before it is there.
        if (to.startsWith("/work/")) await import("../../pages/Project").catch(() => {});
        navigate(to);
        await wait(110);
        await s.animate([{ transform: "none" }, { transform: "translateX(101%)" }], { duration: 460, easing: "cubic-bezier(.6,0,.2,1)", fill: "forwards" }).finished;
      } finally {
        s.style.visibility = "hidden";
        busy.current = false;
      }
    },
    [navigate],
  );

  return (
    <Ctx.Provider value={go}>
      {children}
      <div className="seam" ref={el} aria-hidden="true" />
    </Ctx.Provider>
  );
}

export function SeamLink({ to, onClick, ...rest }) {
  const go = useContext(Ctx);
  return (
    <a
      href={to}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        go(to);
      }}
      {...rest}
    />
  );
}

// Where the page should be after a route change: at #section if there is one, back
// where the visitor was on back and forward, otherwise at the top (set by the page turn).
const spots = "scroll-spots";
export function ScrollKeeper() {
  const { hash, pathname, key } = useLocation();
  const type = useNavigationType();
  const all = useRef(null);

  useLayoutEffect(() => {
    window.history.scrollRestoration = "manual";
    try {
      all.current = JSON.parse(sessionStorage.getItem(spots)) || {};
    } catch {
      all.current = {};
    }
    const save = () => {
      try {
        sessionStorage.setItem(spots, JSON.stringify(all.current));
      } catch {
        // storage blocked: back simply starts at the top
      }
    };
    window.addEventListener("pagehide", save);
    return () => window.removeEventListener("pagehide", save);
  }, []);

  // A plain #link (the menu, "See the work") is scrolled here and never reaches the
  // router: it would read the tap as Back and drag the page to where it just was.
  useEffect(() => {
    let raf = 0;
    const jump = (e) => {
      const link = e.target.closest?.('a[href^="#"]');
      if (!link || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      const id = link.getAttribute("href").slice(1);
      let tries = 0;
      const go = () => {
        const target = document.getElementById(id);
        if (target) {
          target.scrollIntoView({ behavior: "instant" });
          // the skip link also has to move the keyboard there
          if (link.classList.contains("skip-link")) {
            target.tabIndex = -1;
            target.focus({ preventScroll: true });
          }
        }
        else if (id === "top") window.scrollTo({ top: 0, behavior: "instant" });
        // tapped before the rest of the page arrived: wait for it
        else if (tries++ < 600) raf = requestAnimationFrame(go);
      };
      cancelAnimationFrame(raf);
      go();
      window.history.replaceState(window.history.state, "", `#${id}`);
    };
    document.addEventListener("click", jump);
    return () => {
      document.removeEventListener("click", jump);
      cancelAnimationFrame(raf);
    };
  }, []);

  useLayoutEffect(() => {
    const y = type === "POP" ? all.current?.[key] : undefined;
    let tries = 0;
    let raf = 0;
    const place = () => {
      const target = y === undefined && hash ? document.getElementById(hash.slice(1)) : null;
      if (target) return target.scrollIntoView({ behavior: "instant" });
      if (y === undefined && !hash) {
        if (type !== "POP") window.scrollTo({ top: 0, behavior: "instant" });
        return undefined;
      }
      // the page may still be loading: wait until it is tall enough
      if (y !== undefined && document.documentElement.scrollHeight >= y + window.innerHeight) return window.scrollTo({ top: y, behavior: "instant" });
      if (tries++ < 300) raf = requestAnimationFrame(place);
      return undefined;
    };
    place();
    const keep = () => {
      // After a push the address changes a moment before the page does: skip that gap.
      if (all.current && (window.history.state?.key || "default") === key) all.current[key] = Math.round(window.scrollY);
    };
    const t = setTimeout(() => window.addEventListener("scroll", keep, { passive: true }), 200);
    return () => {
      clearTimeout(t);
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", keep);
    };
  }, [hash, pathname, key, type]);
  return null;
}
