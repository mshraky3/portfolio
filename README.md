# Portfolio — Mahmoud Alshraky

English-only React portfolio. One idea runs through it: the seam, a line with digits on one side and the real thing on the other. The hero is a photo, 40% of it drawn in 0s and 1s. Each project then gets its own world instead of one shared template: an answer sheet (SQB), a receipt (Mahfazati), a departure board (HR), a metro map (email gateway), a face made of points (NeuroLink) and two magazine covers (client sites). Every project has its own page at `/work/<slug>`. A small Express API behind it handles the contact form.

**Live:** [alshraky.xyz](https://alshraky.xyz)

> **Ops (2026-10-01).** Frontend = Vercel `web-dev` (alshraky.xyz); API = Vercel `portfolio-api` (`portfolio-api-rose.vercel.app`, mail only through the email gateway, crons `/job-digest` 05:00 UTC and `/evening-checkin` 16:00 UTC); database = schema `portfolio` on Supabase `sqb` (anonymous visitor data, `DATABASE_URL`). Hosting map: working-projects `INFRASTRUCTURE.md`; rules: `project-rules/PORTFOLIO.md`. `job-hunt/` is private and git-ignored.

---

## Stack

| Layer | Tech |
| --- | --- |
| Frontend | React 19, Vite 6, React Router 7, plain CSS, Canvas 2D for the digits and points, no 3D library; self-hosted Bricolage Grotesque and IBM Plex Mono |
| Backend | Node.js, Express 4, `pg` (visitor data), mail through the central email gateway, deployed as a Vercel serverless function |
| Hosting | Vercel (frontend and API deployed separately) |
| Tooling | ESLint 9 (flat config), Python + ReportLab for résumé generation |

---

## Layout

```
frontend/
  index.html         template: fonts and the portrait are preloaded here
  vite.config.js     siteHtml() plugin: writes one HTML file per page (title, meta, share image,
                     JSON-LD, crawler text) and sitemap.xml from content.js
  scripts/github.mjs refreshes src/data/github.json (npm run data:github)
  src/
    data/content.js  every claim on the site, with its source and date
    data/face.json   478 face and 21 hand points MediaPipe found in the portrait
    data/github.json one year of public GitHub contributions
    components/      Portrait, Seam (page turn, scroll position), Hero, Nav, GitHubYear, Journey,
                     contact (Letter: the form), HalfView (drag between code and screen), Footer, Tracker (private /hq)
    worlds/          one file and one stylesheet per project; Swarm (SQB, one dot per question), City (HR),
                     Email (gateway map and simulation), Booth, Devices, Bench (smaller builds)
    pages/           Home, Project (with extras.jsx: what only one project page has), NotFound
    utils/           motion.js, canvas.js (useScene: canvases run only on screen), digits.js, api.js
  public/            resume PDFs, fonts, og/ (share images, 1200x630), robots.txt, video/ (a silent 20 s cut of a real SQB lesson)
backend/             Express API (contact email, resume tracking, job aggregation)
resume-src/          Python generators for the resume variants
job-hunt/            private notes (git-ignored)
```

## Rules for changing the content

- **No number without a source.** Put it in `src/data/content.js` with its source and date, and update `METRICS_AS_OF` when you refresh the figures. The SQB question count is also read live from SQB's public stats.
- The resume generator (`resume-src/gen_resume.py`) carries some of the same facts. Change both, then regenerate the PDFs (command below).
- **The site is written in English.** Arabic appears only as a product shows it: the Mahfazati wordmark and real app screens.
- **HR shows invented data only.** Never a real employee, branch or document.
- **Colours.** The site itself is near-black and magenta. A project's world may use that project's own colours; the client covers use the clients'.
- **SQB counts.** The dots, exams, lessons and accounts in `worlds/Swarm.jsx` are from the live database and repo on 23 Dec 2026. Refresh them together with `content.js`.
- **Honesty.** The cross-device assistant is a finished design, not a product. SQB and HR still send their own mail while the gateway runs beside them. Say so until it changes.
- **Motion.** With the system's "reduce motion" on, every world shows its finished state (`html.still`). `?motion=1` turns motion on for one visit.
- **Contact.** The form is the letter in the email gateway section (`contact/Letter.jsx`). Sending it folds it into an envelope that rides the map (`worlds/Email.jsx`: `ride`, `machine`) while the API really sends it. The envelope waits at "Sent" until the server answers, so the picture never says more than what happened. Visits are not counted in development.
- **Speed.** Everything under the first screen is its own download (`pages/Rest.jsx`), sections off screen are paused (`data-away`), and a failed download reloads once by itself (`main.jsx`). Do not put a long cache on `/assets`: while a release rolls out Vercel can answer 404 for a new file, and a phone would keep that 404.
- **Observers.** Read the last entry of an `IntersectionObserver` callback (`all.at(-1)`), never the first: on a busy phone "hidden" and "visible" arrive together, and the scene would never start.
- **Phones** (`PHONE` in `utils/motion.js`): scenes, the receipt and the ride run faster than on a laptop.
- **To add a project:** add it to `WORK` in `content.js`, make its world in `src/worlds/`, register it in `World.jsx`, and add `public/og/<slug>.jpg`.

## Routes

| Route | What |
| --- | --- |
| `/` | Public portfolio |
| `/work/<slug>` | One project: `sqb`, `mahfazati`, `hr`, `email-gateway`, `neurolink`, `client-sites` |
| `/hq` | Job-Hunt HQ tracker — passphrase-gated, data stored per-browser |
| `/hq/companies`, `/hq/targets`, `/hq/shortlist`, `/hq/it-jobs`, `/hq/route` | Private research pages |

The `/hq` pages exist only in `npm run dev`. Everything under `/hq` is `noindex, nofollow` and keeps its state in `localStorage` only.

---

## Running locally

```bash
cd frontend && npm install && npm run dev
```

```bash
cd backend && npm install && cp .env.example .env && npm run dev
```

Fill in `.env` before starting the API. To point the frontend at a local API, create `frontend/.env.local`:

```bash
echo "VITE_API_BASE=http://localhost:3000" > frontend/.env.local
```

## Other commands

```bash
cd frontend && npm run build
```

```bash
cd frontend && npm run lint
```

Regenerate the résumé variants (`ksa`, `ireland`, `remote`, `enterprise`, `agency`, `health`, `edu`, `gov`, `frontend`):

```bash
python resume-src/gen_resume.py frontend/public/resumes/Mahmoud_Alshraky_Resume_KSA.pdf ksa
```

The default download (`frontend/public/Mahmoud_Ahmed El-Sharaky_Resume.pdf`) is a copy of the KSA variant. Every variant must fit one page: the script shrinks the type a little by itself, and stops with an error if the text is too long.

---

## Deployment

Both halves deploy to Vercel as separate projects.

- **Frontend** — root directory `frontend`. `vercel.json` rewrites all paths to `index.html` so `/hq/*` deep links resolve.
- **Backend** — root directory `backend`. Set `EMAIL_USER`, `EMAIL_PASS`, `ALLOWED_ORIGIN`, and `DIGEST_SECRET` (optionally `CRON_SECRET`) in the project's environment variables.

## Contact

- Email — alshraky3@gmail.com
- LinkedIn — [mahmoud-alshraky](https://www.linkedin.com/in/mahmoud-alshraky)
- GitHub — [@mshraky3](https://github.com/mshraky3)
