// Single source of truth for everything the portfolio states about itself.
// Every number is either read from a dashboard named in `source`, or counted
// from the code named in `source`. Do not add a figure without one of the two.
// The build (vite.config.js) also reads this file to write the page heads and the
// crawler HTML of every route, so it stays plain data: no imports, no JSX.

export const SITE = {
  url: "https://alshraky.xyz",
  name: "Mahmoud Alshraky",
  email: "alshraky3@gmail.com",
  phone: "+966 58 261 9119",
  whatsapp: "https://wa.me/966582619119",
  github: "https://github.com/mshraky3",
  linkedin: "https://www.linkedin.com/in/mahmoud-alshraky",
  instagram: "https://www.instagram.com/m_alshraky/",
  city: "Qassim, Saudi Arabia",
  degree: "B.Sc. Computer Science, Qassim University (graduating June 2027)",
  resume: "/Mahmoud_Ahmed%20El-Sharaky_Resume.pdf",
};

export const TITLE = "Mahmoud Alshraky | Software engineer, full-stack";
export const DESCRIPTION =
  "Full-stack software engineer in Saudi Arabia. I build systems people use, then keep them running: an exam platform with 18,000+ questions, a money app on Google Play, an HR system for 25+ branches and the email gateway behind them.";
export const HEADLINE = "I build systems people use, then keep them running.";

export const METRICS_AS_OF = "23 December 2026";

// Live numbers for SQB; these values show until (or if) the live ones do not arrive.
export const SQB_STATS_URL = "https://medquiz.vercel.app/api/public/stats";
export const SQB_STATS = { questionsTotal: 18639, questionsAnsweredThisMonth: 14251 };

// One real question from SQB's public sample (id 27737 in publicQuestions.json).
export const SQB_QUESTION = {
  stem: "What is a normal systolic blood pressure for a newborn?",
  options: ["40 to 60 mmHg", "60 to 80 mmHg", "80 to 100 mmHg", "100 to 120 mmHg"],
  correct: 1,
  why: "A healthy full-term newborn sits between 60 and 80 mmHg. Below 60 counts as low and needs a cause found.",
};

export const WORK = [
  {
    slug: "sqb",
    name: "SQB",
    line: "The platform Saudi health graduates study on before their licensing exam. Five exams, lessons, videos, an app and a question bank.",
    summary:
      "Five licensing exams (SMLE, SNLE, SDLE, SPHLE and SRTLE), each with its own question bank, plus study paths, mock exams and a performance report. I designed it, built it and run it alone: the website, the API, the database, payments and VAT invoices, the admin panel, email campaigns, lesson videos, the Android app and the Telegram bot.",
    role: "Design, build and operations, solo",
    period: "Feb 2025 to now",
    status: "Live",
    href: "https://www.smle-question-bank.com",
    hrefLabel: "Open SQB",
    code: "https://github.com/mshraky3/MEDQUIZ",
    size: [["32,698", "answers given by students"], ["3,096", "quizzes taken"], ["165", "API endpoints"], ["698", "automated tests"]],
    stats: [
      { value: "560", label: "accounts", source: "SQB database, 23 Dec 2026" },
      { value: "18,639", label: "questions in the bank", source: "SQB public stats, 23 Dec 2026", live: "questionsTotal" },
      { value: "14,251", label: "questions answered in 30 days", source: "SQB public stats, to 23 Dec 2026", live: "questionsAnsweredThisMonth" },
    ],
    decisions: [
      { title: "Videos are built like software", text: "A lesson is written once as a script. Code draws every scene, times it to the voice and renders the film, so 57 videos share one look and a mistake is fixed by building again." },
      { title: "Numbers are counted, never typed", text: "The bank size on the landing page comes from the database and is cached for 15 minutes. A number typed by hand is wrong the day after the next import." },
      { title: "One backend, three doors", text: "The website, the Android app and the Telegram bot share one API, so a fix reaches all three at once. The Android app is in closed testing." },
      { title: "Payment switches itself on", text: "When Moyasar confirms a payment, the plan starts and a VAT invoice is made as a PDF. Nobody has to press anything." },
    ],
    broke: {
      title: "Google could only see 5 pages",
      text: "Until JavaScript ran, the site was one empty page, so search engines found almost nothing. I started sending the public content as ready HTML. Google went from 5 indexed pages to 468.",
      source: "Google Search Console, 30 Aug to 16 Sep 2026",
    },
    stack: ["React 19", "Vite", "Express", "PostgreSQL", "Moyasar", "Expo", "Telegram Bot API"],
  },
  {
    slug: "hr",
    name: "HR platform",
    line: "A whole company on one system: 25+ branches, and everything they do in a day.",
    summary:
      "A healthcare company ran its staff on paper. I built the system that runs it now: employee files, payroll, absence, documents, buses, students, letters, approvals and reports, for head office and every branch, with Hijri and Gregorian dates side by side.",
    role: "Full-stack engineer",
    period: "Oct 2025 to now",
    status: "In use at the company",
    privateNote: "It holds real employee records, so there is no public link. Every name, branch and number here is invented. I show the system itself in a call.",
    size: [["82,000", "lines of code"], ["265", "API endpoints"], ["47", "database tables"], ["25+", "branches, three kinds of account"]],
    stats: [
      { value: "25+", label: "branches on one system", source: "The company, 2026" },
      { value: "90, 60, 30", label: "days ahead, it warns", source: "Alert rules in the code" },
      { value: "757", label: "commits", source: "Git history, 23 Dec 2026" },
    ],
    decisions: [
      { title: "Two calendars, one truth", text: "Saudi documents carry Hijri dates, payroll runs on Gregorian ones. Every expiry shows both, so nobody converts by hand." },
      { title: "Each branch sees only itself", text: "Head office sees everything. A branch signs in with a one-time code and sees its own people, its own gaps and its own deadlines." },
      { title: "Reports people can sign", text: "Payroll, absence and branch reports come out as PDF and Excel, because the last step in an office is still paper." },
    ],
    broke: {
      title: "A rule that blocked everyone",
      text: "To move an employee into the new year, the system demanded that every renewal document be uploaded again within 90 days. Strict, sensible, and it stopped every active employee. Documents now warn. They no longer block.",
      source: "employeeTransitionService.js",
    },
    stack: ["React 19", "Node.js", "Express", "PostgreSQL", "ExcelJS", "PDFKit"],
  },
  {
    slug: "mahfazati",
    name: "Mahfazati",
    native: "محفظتي",
    line: "Your bank already texts you every payment. This app turns the texts into your month.",
    summary:
      "An Android app that reads bank messages on the phone, works out what came in and what went out, and tells you what is safe to spend today. No account, no typing, and the messages never leave the phone.",
    role: "Design, build and release, solo",
    period: "Sep 2026 to now",
    status: "Live on Google Play",
    href: "https://play.google.com/store/apps/details?id=com.m_alshraky3.mahfazati",
    hrefLabel: "Get it on Google Play",
    stats: [
      { value: "20", label: "banks and wallets it understands", source: "Counted in banks.ts, 23 Dec 2026" },
      { value: "695", label: "automated tests passing", source: "Test run, 23 Dec 2026" },
      { value: "0", label: "messages sent to a server", source: "By design: all reading happens on the phone" },
    ],
    decisions: [
      { title: "The phone does the work", text: "Reading, sorting and adding up all run on the device. The easiest way to protect someone's bank messages is to never receive them." },
      { title: "It knows what to ignore", text: "Login codes, declined cards, offers and balance notices also mention money. The parser names each one and skips it, instead of guessing." },
      { title: "The answer without opening the app", text: "Seven home-screen widgets show what is left, what is safe today and what is due next." },
    ],
    broke: {
      title: "A month that went below zero",
      text: "One of the first users opened the app and saw about minus 400. The real total was 9. His bank writes 'Credit local transfer' for money coming in, and the parser read it as money going out. I fixed the rule, and now a total below zero is never shown: the app asks you to check your accounts instead.",
      source: "Google Play also refused the first release over the SMS permission form. Corrected, and live on 20 Oct 2026.",
    },
    stack: ["React Native", "Expo", "TypeScript", "SQLite", "Vitest", "Android widgets"],
  },
  {
    slug: "email-gateway",
    name: "Email gateway",
    line: "It listens for errors, sends the nightly report, runs the campaigns and delivers the sign-in codes.",
    summary:
      "Everything three projects need to say goes in here: crashes caught in a browser or on a server, nightly reports, ad campaigns, expiry alerts, sign-in codes and messages from visitors. It checks who is sending, stops repeats, floods and dead addresses, writes the email in the right language, picks a lane with room left and tries again when a send fails.",
    role: "Design and build",
    period: "Aug 2026 to now",
    status: "Running. This site sends through it. SQB and HR run it beside their own sender until the switch",
    code: "https://github.com/mshraky3/email-services",
    privateNote: "The control panel shows real people's email, so it stays private.",
    stats: [
      { value: "3", label: "lanes, and it changes at 95 emails", source: "DEFAULT_DAILY_BUDGET in quota.ts" },
      { value: "9", label: "kinds of message, from three projects", source: "Events in the SQB, HR and site code, 23 Dec 2026" },
      { value: "44", label: "automated tests", source: "Counted in tests/, 23 Dec 2026" },
    ],
    decisions: [
      { title: "I deleted the clever part", text: "The first version reserved space by priority to decide what to drop when the day was full. Then the answer became: drop nothing, use the next lane. The whole scheduler went in the bin." },
      { title: "Forty-seven errors, one email", text: "When a page breaks, every visitor sends the same error. The first one goes out at once. The rest are counted, so the number arrives and the noise does not." },
      { title: "A day is the last 24 hours", text: "The provider does not say when its day resets. Counting the last 24 hours is always safe, whichever clock they use." },
      { title: "The same email never goes twice", text: "A request can carry its own key. If a project retries, the gateway recognises the key and sends nothing new." },
    ],
    broke: {
      title: "101 emails on a 100 day",
      text: "One busy afternoon in November the free account went past its limit, and the backup lane never woke up. Two projects were still sending around the gateway. The lesson stayed: a backup only protects what passes through it.",
      source: "30 Nov 2026",
    },
    stack: ["Next.js", "TypeScript", "PostgreSQL", "Resend", "Gmail SMTP"],
  },
  {
    slug: "photo-booth",
    name: "Photo booth",
    line: "A client's photo booth that stays locked until the payment goes through.",
    summary:
      "A photo booth on a laptop cannot tell who has paid. I built the Windows app that can: it covers the screen with a payment code, waits for the money, starts the camera session and locks the booth again. It runs on the booth's own laptop, with no server of mine in between.",
    role: "Design, build and setup on site",
    period: "Sep 2026",
    status: "Installed on the client's machine",
    code: "https://github.com/mshraky3/paybooth",
    stats: [
      { value: "2 s", label: "between payment checks", source: "poll_seconds in paybooth.py" },
      { value: "5 min", label: "and it locks itself, whatever happens", source: "session_timeout_seconds in paybooth.py" },
      { value: "1", label: "file to install", source: "PayBooth.exe" },
    ],
    decisions: [
      { title: "The client holds the key", text: "The payment key is typed once by the owner, on their own laptop. It is never in the code, and I never have it." },
      { title: "It never trusts one signal", text: "The camera software says when a session ends. If that message never comes, a timer locks the booth anyway, so nobody gets a free session." },
      { title: "Bad internet is normal", text: "The connection will drop, so the app expects it. If a payment code cannot be made, it says so and tries again every five seconds." },
    ],
    stack: ["Python", "Tkinter", "Moyasar", "dslrBooth"],
  },
  {
    slug: "neurolink",
    name: "NeuroLink",
    line: "A three-minute game that watches how a child moves, and leaves the judging to a doctor.",
    summary:
      "A child plays while the webcam follows the face and one hand. Everything is measured in the browser, and the video never leaves the device. The doctor sees only what is new today.",
    role: "Design and build",
    period: "2026",
    status: "Prototype",
    privateNote: "A prototype, not a medical device. It has not been clinically validated, and it does not diagnose. The code is private; I run it live in a call.",
    stats: [
      { value: "478", label: "points on the face", source: "MediaPipe Face Landmarker" },
      { value: "21", label: "points on the hand", source: "MediaPipe Hand Landmarker" },
      { value: "3:05", label: "minutes, in six short blocks", source: "Game protocol in the code" },
    ],
    decisions: [
      { title: "One file may touch the camera", text: "The build fails if any other file asks for it. Privacy here is a test that runs every time, not a promise on a page." },
      { title: "The code may not name a condition", text: "A second check fails the build if diagnostic words appear anywhere in it. The tool measures. It has no opinion." },
      { title: "One note, three answers", text: "The doctor gets a single message: add it to the record, ask for a referral, or dismiss it. Every number shows where it came from." },
    ],
    broke: {
      title: "The score did not match the protocol",
      text: "I checked the scoring code line by line against its own written protocol and found gaps in gaze, calibration and the minimum video quality. All three were fixed, and 31 tests now guard the scoring.",
      source: "14 Sep 2026",
    },
    stack: ["TypeScript", "React", "MediaPipe", "FastAPI"],
  },
  {
    slug: "client-sites",
    name: "Client sites",
    line: "Two clients who could not look less alike, so their sites do not either.",
    summary: "A law firm that needs trust in the first second, and an environmental consultancy that wanted a planet you can turn. Both in Arabic first, both live.",
    role: "Freelance",
    period: "2025 to 2026",
    status: "Both live",
    stats: [],
    decisions: [
      { title: "Right-to-left from the first line", text: "Both sites open in Arabic, so they were designed that way. Spacing, icons and reading order start from the right." },
      { title: "One tap to a person", text: "Visitors to a law firm want to ask, not browse. Each practice area has its own WhatsApp button." },
    ],
    stack: ["React", "Three.js", "Vite", "Schema.org"],
    sites: [
      { id: "law", name: "Al-Haysoni", kind: "Law firm", period: "Jul to Aug 2025", href: "https://www.alhisony.com", host: "alhisony.com", lines: ["Arabic and English", "A WhatsApp line for each practice area", "Built to be found on Google"] },
      { id: "erth", name: "Erth", kind: "Environmental consultancy", period: "2025, redesigned Sep 2026", href: "https://erthfc.com", host: "erthfc.com", lines: ["A globe you can turn", "Dark and light themes", "A fingerprint drawn by maths"] },
    ],
  },
  {
    slug: "cross-device",
    name: "Cross-device assistant",
    line: "All your devices as one, with no cloud in the middle.",
    summary:
      "The same photos sit on a phone, a laptop and a tablet, and nobody knows which copy is the last. This assistant links one person's devices directly over the home network, finds the copies, searches everything at once, and runs its AI on the strongest device you own.",
    role: "Team lead, team of five",
    period: "Sep 2026 to now",
    status: "Design finished, not built yet",
    privateNote: "This is a complete system design, not a product you can install today. The files in the animation are invented.",
    stats: [
      { value: "5", label: "systems: Windows, macOS, Linux, Android and iOS", source: "System design, Dec 2026" },
      { value: "8", label: "functions, all off until you switch them on", source: "System design, Dec 2026" },
      { value: "0", label: "cloud servers", source: "By design: it works without internet" },
    ],
    decisions: [
      { title: "A device that is off still counts", text: "Every device keeps a signed copy of the others' file lists. You can find a file on a phone that is switched off, and know where it is." },
      { title: "One AI, on your own machine", text: "The strongest device runs the models. If it is off, only similar-photo detection and search by meaning pause. Everything else carries on." },
      { title: "Trust starts with six digits", text: "Two devices pair once, with a code to scan and the same six-digit number on both screens. An unknown device can ask to pair, and nothing more." },
    ],
    stack: ["Local network discovery", "On-device AI models", "an encrypted database"],
  },
];

// Smaller builds. All real; `note` says honestly where each one stands.
export const BENCH = [
  { id: "tv", name: "YouTube on an old TV", text: "The TV has 512 MB of memory and an Android from 2013. The laptop does the hard work, a phone app is the remote, and the TV plays.", note: "Python and Expo, 2026. Paused." },
  { id: "drop", name: "PhoneDrop", text: "Moves videos and files between a laptop and a phone over Wi-Fi. Scan a code once and drag.", note: "Python, 2026." },
  { id: "widget", name: "Wedgite", text: "Turns any website into a widget on the phone's home screen.", note: "TypeScript, Next.js and Expo, 2026. Retired." },
  { id: "map", name: "Hirfa", text: "Finds a craftsman near you. Workers drop a pin on the map and post what they can do.", note: "React, Leaflet and Express, 2025. Retired." },
  { id: "list", name: "Tech employers", text: "145 Saudi tech employers, graded and filtered by region.", note: "React, 2026. Retired." },
  { id: "qr", name: "QR pictures", text: "Turns a link into a QR code drawn with words, emoji or an image, and still readable.", note: "Express and sharp, 2025. Retired." },
];

// Commits per project, counted with git rev-list on 23 Dec 2026.
export const COMMITS = [
  ["SQB", 840],
  ["HR platform", 757],
  ["Mahfazati", 110],
  ["This site", 105],
];

// Newest first, drawn as a git graph. `lane` is the branch, `open` keeps it running.
export const JOURNEY = [
  { date: "June 2027", title: "Graduate", text: "B.Sc. Computer Science, Qassim University. Not merged yet.", lane: 0, future: true },
  { date: "October 2026", title: "Mahfazati goes live on Google Play", text: "Twenty-six days after its first commit.", lane: 4 },
  { date: "September 2026", title: "Mahfazati, first commit", text: "A money app that reads bank messages on the phone.", lane: 4, start: true },
  { date: "September 2026", title: "Photo booth", text: "Freelance. A payment lock, installed on the client's own machine.", lane: 4, stub: true },
  { date: "September 2026", title: "NeuroLink prototype", text: "Face and hand tracking in the browser, built for Let's Pitch It 2026 (GDG Qassim).", lane: 4, stub: true },
  { date: "August 2026", title: "Email gateway", text: "One email service shared by all my projects.", lane: 3, start: true },
  { date: "October 2025", title: "HR platform, Ultimate Care Rehabilitation Co.", text: "Full-stack software engineer. A system from scratch for a healthcare company with 25+ branches and 600+ employees.", lane: 2, start: true },
  { date: "July 2025", title: "Al-Haysoni Law Firm", text: "Freelance. A bilingual site, delivered in August.", lane: 2, stub: true },
  { date: "2025", title: "Erth Environmental Services", text: "Freelance. Redesigned in September 2026 around a 3D globe.", lane: 2, stub: true },
  { date: "February 2025", title: "SQB", text: "The exam bank. First version, and the one I still run every day.", lane: 1, start: true },
];

export const SKILLS = [
  ["Daily", "JavaScript, TypeScript, React, Node.js, Express, PostgreSQL"],
  ["Mobile", "React Native, Expo, Android widgets, Google Play releases"],
  ["Also", "Python, FastAPI, Next.js, Three.js, MediaPipe"],
  ["Running it", "Vercel, Supabase, Neon, payments, email delivery, search, automated tests"],
];
