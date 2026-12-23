import { useCount } from "../utils/motion";
import { project } from "./World";
import "./Size.css";

function Num({ children }) {
  const ref = useCount(children);
  return <dt ref={ref}>{children}</dt>;
}

export default function Size({ slug }) {
  return (
    <dl className="hr-size">
      {project(slug).size.map(([v, k]) => (
        <div key={k}>
          <Num>{v}</Num>
          <dd>{k}</dd>
        </div>
      ))}
    </dl>
  );
}
