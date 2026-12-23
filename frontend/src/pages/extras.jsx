import { useCallback, useState } from "react";
import sqbHome from "../assets/screens/sqb-home.webp";
import hrExpiry from "../assets/shots/hr-expiry.webp";
import hrYear from "../assets/shots/hr-yearcycle.webp";
import hrStaffing from "../assets/shots/hr-staffing.webp";
import mzHome from "../assets/screens/mz-home.webp";
import mzToday from "../assets/screens/mz-today.webp";
import mzWidgets from "../assets/screens/mz-widgets.webp";
import mzAnalysis from "../assets/screens/mz-analysis.webp";
import me from "../assets/me/me-820.webp";
import FACE from "../data/face.json";
import HalfView, { Code } from "../components/HalfView/HalfView";
import { Question, SqbStage } from "../worlds/Sqb";
import { Receipt } from "../worlds/Mahfazati";
import { HrStage } from "../worlds/Hr";
import { Metro } from "../worlds/Email";
import { FaceStars } from "../worlds/Neuro";
import { Covers } from "../worlds/Clients";
import { BoothStage } from "../worlds/Booth";
import { DevicesStage } from "../worlds/Devices";

// Shortened from backend/app.js in the public MEDQUIZ repository.
const SQB_CODE = `app.get('/api/public/stats', async (req, res) => {
  if (cache && now - cache.at < 15 * 60 * 1000) {
    return res.json({ ...cache.data, cached: true });
  }
  const [inventory, answered] = await Promise.all([
    db.query(\`SELECT COUNT(*)::int AS n
              FROM questions\`),
    db.query(\`SELECT COUNT(*)::int AS n
              FROM user_question_attempts
              WHERE ... INTERVAL '30 days'\`),
  ]);
  cache = { data, at: now };
  res.json({ ...data, cached: false });
});`;

// Shortened from utils/dailyAlerts.js in the public HR repository.
const HR_CODE = `SELECT
  COUNT(*) FILTER (
    WHERE contract_end_date_gregorian < CURRENT_DATE
  ) AS expired_contracts,

  COUNT(*) FILTER (
    WHERE id_expiry_date_gregorian
      <= CURRENT_DATE + INTERVAL '30 days'
      AND id_expiry_date_gregorian >= CURRENT_DATE
  ) AS ids_expiring_soon,

  COUNT(*) FILTER (
    WHERE data_completion_status = 'incomplete'
  ) AS incomplete_data
FROM employees`;

// From lib/transport-choice.ts in the public email-services repository.
const LANE_CODE = `if (i.resendAvailable)
  return 'resend';

if (i.resend2Configured && i.resend2Available)
  return 'resend2';

if (i.allowed('gmail'))
  return 'gmail';`;

function Shot({ src, alt, children, w = 1512, h = 806 }) {
  return (
    <figure className="shot">
      <img src={src} alt={alt} width={w} height={h} loading="lazy" decoding="async" />
      <figcaption>{children}</figcaption>
    </figure>
  );
}

function SqbMore() {
  return (
    <>
      <h2 className="pj-h">The same page, both halves</h2>
      <p className="pj-p">Drag the seam. On the right, the page students open. On the left, the code that counts the questions it shows.</p>
      <HalfView label="Move between the code and the SQB home page" ratio="1600 / 1000" under={<Code>{SQB_CODE}</Code>} over={<img src={sqbHome} alt="SQB home page in Arabic, showing 18,639 questions in the bank" loading="lazy" />} />
      <h2 className="pj-h">One question of the 18,639</h2>
      <Question />
    </>
  );
}

const PARTS = [
  ["Purchase", "What happened", "Money out"],
  [": "],
  ["SAR 236.50", "How much", "236.50"],
  [" at "],
  ["AL WADI MARKET", "Where", "Groceries"],
  [", card "],
  ["*4417", "Which card", "Main account"],
];
function MahfazatiStage() {
  return (
    <div className="mz-stage">
      <Receipt />
      <div>
        <h2 className="pj-h">One message, taken apart</h2>
        <p className="ap" aria-label="Purchase: SAR 236.50 at AL WADI MARKET, card *4417">
          {PARTS.map(([t, k], i) => (k ? <mark key={i}>{t}</mark> : <span key={i}>{t}</span>))}
        </p>
        <dl className="ap-out">
          {PARTS.filter((p) => p[1]).map(([, k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

function MahfazatiMore() {
  return (
    <>
      <h2 className="pj-h">In the app</h2>
      <p className="pj-p">The app is in Arabic. Every amount on these screens is invented.</p>
      <div className="phones" tabIndex={0} role="group" aria-label="App screens, scroll sideways">
        <img src={mzHome} alt="Home: the month's balance, income and spending" width="720" height="1280" loading="lazy" />
        <img src={mzToday} alt="How much is safe to spend today" width="720" height="1280" loading="lazy" />
        <img src={mzWidgets} alt="Home-screen widgets" width="720" height="1280" loading="lazy" />
        <img src={mzAnalysis} alt="Analysis of the month's spending" width="720" height="1280" loading="lazy" />
      </div>
    </>
  );
}

function HrMore() {
  return (
    <>
      <h2 className="pj-h">The same alert, both halves</h2>
      <p className="pj-p">Drag the seam. On the right, the expiry page a manager opens. On the left, the query behind the morning alert. The screens are the real code running on invented people and branches.</p>
      <HalfView label="Move between the query and the expiry page" ratio="1512 / 860" under={<Code>{HR_CODE}</Code>} over={<img src={hrExpiry} alt="Expiry dates page of the HR system in Arabic, with counts by type and a table of invented employees" loading="lazy" />} />
      <div className="shots">
        <Shot src={hrYear} alt="Year follow-up page with each branch's progress">
          Which branches finished the new-year review, and what is still missing in the others.
        </Shot>
        <Shot src={hrStaffing} alt="Staffing page comparing required and present staff per branch">
          How many staff a branch needs, worked out from the people it cares for.
        </Shot>
      </div>
    </>
  );
}

const LIT = [1, 4, 7];
function EmailStage() {
  const [lane, setLane] = useState(0);
  const onLane = useCallback((l) => setLane(l), []);
  return (
    <>
      <Metro onLane={onLane} />
      <div className="lane-code">
        <p className="pj-p">The whole decision is these few lines. Send a campaign above, and watch which one answers.</p>
        <Code lit={LIT[lane]}>{LANE_CODE}</Code>
      </div>
    </>
  );
}

const line = (flat, list) => {
  let d = "";
  for (let i = 0; i < list.length; i += 2) d += `M${flat[list[i] * 3]} ${flat[list[i] * 3 + 1]}L${flat[list[i + 1] * 3]} ${flat[list[i + 1] * 3 + 1]}`;
  return d;
};
const dots = (flat) => Array.from({ length: flat.length / 3 }, (_, i) => [flat[i * 3], flat[i * 3 + 1]]);

function NeuroMore() {
  return (
    <>
      <h2 className="pj-h">What the camera sees, what the tracker keeps</h2>
      <p className="pj-p">Drag the seam over my photo. These are the 478 face points and 21 hand points the tracker really found in it. Only the points are used; the picture is thrown away.</p>
      <div className="nl-half">
        <HalfView
          label="Move between the tracked points and the photo"
          ratio="1100 / 1160"
          start={50}
          under={
            <svg viewBox="0 60 1100 1160" aria-hidden="true">
              <path d={line(FACE.face, FACE.mesh)} stroke="#c147e9" strokeOpacity=".5" />
              <path d={line(FACE.face, FACE.lines)} stroke="#eeb0ff" strokeWidth="2.5" />
              <path d={line(FACE.hand, FACE.handLines)} stroke="#c147e9" strokeWidth="5" />
              {dots(FACE.face).map(([x, y], i) => (
                <circle key={i} cx={x} cy={y} r="2.4" fill="#fff" />
              ))}
              {dots(FACE.hand).map(([x, y], i) => (
                <circle key={i} cx={x} cy={y} r="8" fill="#fff" />
              ))}
            </svg>
          }
          over={
            <div className="nl-photo">
              <img src={me} alt="Mahmoud Alshraky holding a bag strap" width="820" height="1044" />
            </div>
          }
        />
      </div>
    </>
  );
}

// The object each page opens on, and what follows it.
export const STAGE = { sqb: SqbStage, mahfazati: MahfazatiStage, hr: HrStage, "email-gateway": EmailStage, neurolink: FaceStars, "client-sites": Covers, "photo-booth": BoothStage, "cross-device": DevicesStage };
export const MORE = { sqb: SqbMore, mahfazati: MahfazatiMore, hr: HrMore, neurolink: NeuroMore };
