import { useEffect, useRef } from "react";
import { isStill } from "../utils/motion";

const WHEEL = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

// One split-flap line. Characters roll to their new value by hand, outside React,
// so a hundred and fifty flaps can move without a render each.
export function Flaps({ text, len, end = false, tone }) {
  const ref = useRef(null);
  const target = (end ? text.padStart(len) : text.padEnd(len)).slice(0, len);
  useEffect(() => {
    const cells = [...ref.current.children];
    if (isStill()) {
      cells.forEach((c, i) => (c.textContent = target[i]));
      return undefined;
    }
    const left = cells.map((c, i) => (c.textContent === target[i] ? 0 : 3 + ((i * 5 + target.charCodeAt(i)) % 6)));
    let timer = 0;
    const tick = () => {
      let busy = false;
      cells.forEach((c, i) => {
        if (!left[i]) return;
        left[i] -= 1;
        c.textContent = left[i] ? WHEEL[(Math.random() * WHEEL.length) | 0] : target[i];
        c.dataset.f = c.dataset.f === "1" ? "2" : "1";
        busy = busy || left[i] > 0;
      });
      if (busy) timer = setTimeout(tick, 48);
    };
    tick();
    return () => clearTimeout(timer);
  }, [target]);
  return (
    <span className="fl" ref={ref} data-tone={tone}>
      {Array.from({ length: len }, (_, i) => (
        <b key={i}> </b>
      ))}
    </span>
  );
}
