import { useEffect, useRef, useState } from "react";
import lesson from "../assets/screens/sqb-lesson.webp";
import answer from "../assets/screens/sqb-answer.webp";
import report from "../assets/screens/sqb-report.webp";
import path from "../assets/screens/sqb-path.webp";
import { SQB_QUESTION, SQB_STATS, SQB_STATS_URL } from "../data/content";
import { isStill, useInView } from "../utils/motion";
import Swarm from "./Swarm";
import { Words, World, project } from "./World";
import Size from "./Size";
import "./Sqb.css";

let cache = null;
export function useSqbStats() {
  const [stats, setStats] = useState(cache || SQB_STATS);
  useEffect(() => {
    if (cache) return;
    fetch(SQB_STATS_URL)
      .then((r) => r.json())
      .then((d) => {
        if (d.questionsTotal > 1000) {
          cache = d;
          setStats(d);
        }
      })
      .catch(() => {});
  }, []);
  return stats;
}

// One real question from the public sample.
export function Question() {
  const [pick, setPick] = useState(null);
  const q = SQB_QUESTION;
  return (
    <fieldset className="q" data-done={pick !== null || undefined}>
      <legend>{q.stem}</legend>
      <div className="q-opts">
        {q.options.map((o, i) => (
          <label key={o} data-state={pick === null ? undefined : i === q.correct ? "right" : i === pick ? "wrong" : "rest"}>
            <input type="radio" name="sqb-q" checked={pick === i} onChange={() => setPick(i)} />
            <span className="q-bub">{"ABCD"[i]}</span>
            <span>{o}</span>
          </label>
        ))}
      </div>
      <p className="q-why" role="status">
        {pick === null ? "A real question from the bank. Fill a bubble." : `${pick === q.correct ? "Correct." : `Not this one. It is ${"ABCD"[q.correct]}.`} ${q.why}`}
      </p>
    </fieldset>
  );
}

// A real lesson video and three real screens of a demo account.
export function Platform() {
  const [ref, near] = useInView({ live: true, margin: "120px", threshold: 0 });
  const film = useRef(null);
  const [stop, setStop] = useState(isStill());
  useEffect(() => {
    if (near && !stop) film.current.play().catch(() => {});
    else film.current.pause();
  }, [near, stop]);
  return (
    <div className="pf" ref={ref}>
      <figure className="pf-film">
        <video ref={film} muted loop playsInline preload="none" poster={lesson} width="1120" height="630" src="/video/sqb-lesson.mp4" aria-label="Part of a lesson video about antenatal scans, played fast and without sound" />
        <figcaption>
          <span>A real lesson, played fast</span>
          <button type="button" aria-pressed={stop} onClick={() => setStop((v) => !v)}>
            {stop ? "Play" : "Pause"}
          </button>
        </figcaption>
      </figure>
      <div className="pf-phones">
        {[
          [answer, 676, "It explains the answer", "A question answered in the app, with the right option in green and the reason under it"],
          [report, 684, "It finds the weak topics", "The performance report: overall accuracy and the weakest subject"],
          [path, 684, "It says what to study next", "The study path, with four stages and fifty steps"],
        ].map(([src, h, cap, alt]) => (
          <figure key={cap}>
            <img src={src} alt={alt} width="390" height={h} loading="lazy" decoding="async" />
            <figcaption>{cap}</figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}

export function SqbStage() {
  const stats = useSqbStats();
  return (
    <>
      <Swarm total={stats.questionsTotal} />
      <Size slug="sqb" />
      <Platform />
    </>
  );
}

export default function Sqb() {
  const stats = useSqbStats();
  return (
    <World slug="sqb">
      <Words p={project("sqb")} />
      <Swarm total={stats.questionsTotal} />
      <Size slug="sqb" />
      <Platform />
    </World>
  );
}
