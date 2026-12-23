import { useEffect, useRef, useState } from "react";
import { isStill, useInView } from "../../utils/motion";
import "./HalfView.css";

// Drag the seam: left is what runs underneath, right is what people see.
export default function HalfView({ under, over, label, ratio = "16 / 10", start = 46 }) {
  const [ref, seen] = useInView({ threshold: 0.4 });
  const [cut, setCut] = useState(isStill() ? start : 0);
  const touched = useRef(false);
  useEffect(() => {
    if (!seen || touched.current) return undefined;
    const t = setTimeout(() => setCut(start), 200);
    return () => clearTimeout(t);
  }, [seen, start]);
  return (
    <div className="hv" ref={ref} style={{ "--cut": `${cut}%`, aspectRatio: ratio }} data-free={touched.current || undefined}>
      <div className="hv-under">{under}</div>
      <div className="hv-over">{over}</div>
      <input
        type="range"
        min="0"
        max="100"
        value={cut}
        aria-label={label}
        aria-valuetext={`${cut}% code, ${100 - cut}% screen`}
        onChange={(e) => {
          touched.current = true;
          setCut(Number(e.target.value));
        }}
      />
      <span className="hv-seam" aria-hidden="true" />
    </div>
  );
}

export function Code({ children, lit }) {
  return (
    <pre className="code">
      <code>
        {children.split("\n").map((l, i) => (
          <span key={i} data-lit={lit === i || undefined}>
            {l || " "}
            {"\n"}
          </span>
        ))}
      </code>
    </pre>
  );
}
