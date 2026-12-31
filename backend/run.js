// A private daily page for the owner, plus the two e-mails that go with it.
// Everything personal (plan, contacts, messages) lives in the database, because
// this repository is public.
//
// Rules the server enforces, so the page cannot be talked out of them:
//  - a day counts only when something was sent to a named person or company
//  - there is no pause, delete or "done for today" route
//  - only a logged contract ends the run
//  - at most MAX_SKIPS skips a day, each with a reason
//  - a reply, an interview or an offer puts "answer them" at the top of the queue
//  - after EASY_AFTER empty days the smallest action comes first
//
// Sign-in: a one-time link mailed to the owner's address. No password exists.
import crypto from "node:crypto";
import express from "express";
import { runPage, enterPage, loginPage } from "./run-page.js";
import { icon192, icon512 } from "./run-icon.js";
import { findJobs, isClosed } from "./run-finder.js";

const DAY = 86400000;
const MAX_SKIPS = 3;
const EASY_AFTER = 3;
const LOW_QUEUE_DAYS = 7;
const FIND_EVERY_HOURS = 3;
// Found jobs fill gaps, they do not push out the chosen ones: few while the queue
// is long, more when it runs low.
const newPerDay = (queueDays) => (queueDays < LOW_QUEUE_DAYS ? 6 : queueDays < 14 ? 3 : 1);
const LINK_HOURS = 72;
const SESSION_DAYS = 200;
const COOKIE = "run_s";
const LOG_KINDS = new Set(["sent", "reply", "interview", "offer", "project", "payment", "contract"]);
const NEXT_STEP = { reply: "Answer", interview: "Get ready for the interview with", offer: "Answer the offer from" };

const hash = (t) => crypto.createHash("sha256").update(t).digest("hex");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const text = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const safeUrl = (u) => (/^(https?:\/\/|mailto:|tel:)/i.test(u || "") ? u : null);

export const riyadhDay = (d) => new Date(d.getTime() + 3 * 3600000).toISOString().slice(0, 10);
const riyadhHour = (d) => new Date(d.getTime() + 3 * 3600000).getUTCHours();
const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);

export function createRun({ query, sendMail, ownerEmail, baseUrl, now = () => new Date(), find = findJobs, closed = isClosed }) {
  const kv = async (key) => (await query("select value from portfolio.run_kv where key = $1", [key])).rows[0]?.value ?? null;
  const setKv = (key, value) =>
    query(
      `insert into portfolio.run_kv (key, value, updated_at) values ($1, $2, now())
       on conflict (key) do update set value = excluded.value, updated_at = now()`,
      [key, JSON.stringify(value)],
    );

  async function newToken(kind, ms) {
    const token = crypto.randomBytes(32).toString("base64url");
    await query("insert into portfolio.run_auth (hash, kind, expires_at) values ($1, $2, $3)", [hash(token), kind, new Date(now().getTime() + ms)]);
    return token;
  }

  async function signedIn(req) {
    const m = /(?:^|;\s*)run_s=([\w-]{20,})/.exec(req.headers.cookie || "");
    if (!m) return false;
    const r = await query("select 1 from portfolio.run_auth where hash = $1 and kind = 'session' and expires_at > $2", [hash(m[1]), now()]);
    return r.rows.length > 0;
  }

  const ITEM = "id, slug, lane, title, why, body, url, not_before::text as not_before, status";
  // easy: a one-tap message first, but only at an hour when a message is polite.
  async function nextItems(limit, easy) {
    const h = riyadhHour(now());
    const r = await query(
      `select ${ITEM} from portfolio.run_items
       where status = 'ready' and counts and (not_before is null or not_before <= $1::date)
       order by (sort < 5) desc, ($3 and coalesce(url, '') like 'https://wa.me/%') desc, sort, id limit $2`,
      [riyadhDay(now()), limit, Boolean(easy) && h >= 9 && h < 19],
    );
    return r.rows;
  }

  async function state() {
    const plan = await kv("plan");
    if (!plan) return { empty: true };
    const today = riyadhDay(now());
    const [days, lanes, log, ready, ideas, mail, contract, due, months, found] = await Promise.all([
      query("select day::text as day, count(*)::int as n from portfolio.run_log where kind = 'sent' and not void group by day order by day"),
      query("select lane, kind, count(*)::int as n, coalesce(sum(amount), 0)::float as sar from portfolio.run_log where not void group by lane, kind"),
      query("select id, at, day::text as day, kind, lane, who, note, amount::float as amount from portfolio.run_log where not void and kind <> 'idea' order by id desc limit 60"),
      query("select count(*)::int as n from portfolio.run_items where status = 'ready' and counts"),
      query("select id, who, day::text as day from portfolio.run_log where kind = 'idea' and not void order by id desc limit 30"),
      kv("lastMail"),
      query("select who, note, amount::float as amount, day::text as day from portfolio.run_log where kind = 'contract' and not void order by id limit 1"),
      query(`select ${ITEM} from portfolio.run_items where status = 'ready' and not counts order by not_before nulls first, sort, id`),
      query("select distinct to_char(day, 'YYYY-MM') as m from portfolio.run_log where kind = 'payment' and not void order by m desc"),
      kv("finder"),
    ]);
    const byDay = Object.fromEntries(days.rows.map((d) => [d.day, d.n]));
    const total = (k) => lanes.rows.filter((r) => r.kind === k).reduce((a, r) => a + r.n, 0);
    // After the last day the count simply goes on: only a contract ends it.
    const planned = daysBetween(plan.start, plan.end) + 1;
    const dayNo = Math.max(daysBetween(plan.start, today) + 1, 0);
    const length = Math.max(planned, dayNo);
    const weekAgo = riyadhDay(new Date(now().getTime() - 6 * DAY));
    const past = Array.from({ length: Math.max(dayNo - 1, 0) }, (_, i) => riyadhDay(new Date(Date.parse(plan.start) + i * DAY)));
    const goal = today >= plan.targetFrom ? plan.target : plan.floor;
    let idle = 0;
    while (idle < past.length && !byDay[past[past.length - 1 - idle]]) idle++;
    // Months in a row with money in, counted back from this month or the last one.
    const paid = new Set(months.rows.map((r) => r.m));
    let [y, m] = today.split("-").map(Number), money = 0;
    const back = () => { if (--m === 0) { m = 12; y--; } };
    const key = () => `${y}-${String(m).padStart(2, "0")}`;
    if (!paid.has(key())) back();
    while (paid.has(key())) { money++; back(); }
    return {
      plan,
      today,
      dayNo,
      length,
      left: Math.max(daysBetween(today, plan.end), 0),
      over: Math.max(daysBetween(plan.end, today), 0),
      goal,
      sentToday: byDay[today] || 0,
      byDay,
      idle,
      missed: past.filter((d) => !byDay[d]).length,
      week: days.rows.filter((d) => d.day >= weekAgo && d.day <= today).reduce((a, d) => a + d.n, 0),
      totals: {
        sent: total("sent"),
        reply: total("reply"),
        interview: total("interview"),
        offer: total("offer"),
        project: total("project"),
        sar: lanes.rows.filter((r) => r.kind === "payment").reduce((a, r) => a + r.sar, 0),
        moneyMonths: money,
      },
      lanes: lanes.rows,
      next: await nextItems(4, idle >= EASY_AFTER && !byDay[today]),
      due: due.rows.filter((d) => !d.not_before || d.not_before <= today),
      ahead: due.rows.filter((d) => d.not_before > today).slice(0, 12),
      ready: ready.rows[0].n,
      queueDays: Math.floor(ready.rows[0].n / Math.max(goal, 1)),
      skipsLeft: Math.max(MAX_SKIPS - log.rows.filter((r) => r.kind === "skip" && r.day === today).length, 0),
      log: log.rows,
      ideas: ideas.rows,
      lastMail: mail,
      // No mail at all by the second day is a fault too, not only a failed one.
      mailLate: !contract.rows[0] && (mail ? !mail.ok || now() - Date.parse(mail.at) > 30 * 3600000 : dayNo > 1),
      lastFind: found?.at || null,
      contract: contract.rows[0] || null,
      nextReview: (plan.reviews || []).find((d) => d >= today) || null,
    };
  }

  // ── the whole picture as text, for any assistant on any account ────────────
  function brief(s) {
    const L = (id) => s.plan.lanes.find((l) => l.id === id)?.name || id;
    const n = (lane, kind) => s.lanes.find((r) => r.lane === lane && r.kind === kind)?.n || 0;
    const line = (i) => `- [${L(i.lane)}] ${i.title}${i.not_before ? ` (from ${i.not_before})` : ""}${/^https:/.test(i.url || "") && i.url.length < 300 ? ` ${i.url}` : ""}`;
    return [
      "# Until it lands: where I am, for any assistant",
      `Date: ${s.today}. Day ${s.dayNo}, ${s.over ? `${s.over} days past the planned end` : `${s.left} days left (until ${s.plan.end})`}. Page: ${baseUrl}/run`,
      ...(s.plan.agents ? ["", "## How to help me", ...s.plan.agents.map((a) => `- ${a}`)] : []),
      "", "## Goals", ...s.plan.goals.map((g) => `- ${g.title}: ${g.text}`),
      ...(s.plan.facts ? ["", "## Facts about me", ...s.plan.facts.map((f) => `- ${f}`)] : []),
      "", "## Numbers",
      `Sent today ${s.sentToday} of ${s.goal}. Sent ${s.totals.sent}, last 7 days ${s.week}, replies ${s.totals.reply}, interviews ${s.totals.interview}, offers ${s.totals.offer}, short jobs ${s.totals.project}, received ${s.totals.sar} SAR, months in a row with money ${s.totals.moneyMonths}. Empty days ${s.missed}, in a row now ${s.idle}.`,
      "", "## Tracks", ...s.plan.lanes.map((l) => `- ${l.name}: ${n(l.id, "sent")} sent, ${n(l.id, "reply")} replies, ${n(l.id, "interview")} interviews. ${l.rule}`),
      ...(s.plan.horizons ? ["", "## The road", ...s.plan.horizons.map((h) => `- ${h.when}: ${h.text}`)] : []),
      "", "## Due now", ...(s.due.length ? s.due.map(line) : ["- nothing"]),
      "", `## Next to send (${s.ready} ready, about ${s.queueDays} days)`, ...s.next.map(line),
      "", "## Dates ahead", ...(s.ahead.length ? s.ahead.map(line) : ["- none"]),
      "", "## Last events", ...(s.log.length ? s.log.slice(0, 40).map((e) => `- ${e.day} ${e.kind}: ${e.who}${e.amount ? ` (${e.amount} SAR)` : ""}${e.note ? `. ${e.note}` : ""}`) : ["- nothing yet"]),
      "", "## To add actions",
      `Give me one JSON list. I paste it on the page under "Add actions". Each one: {"slug":"unique-id","lane":"${s.plan.lanes.map((l) => l.id).join("|")}","title":"Company, city: role","why":"why it fits, what you checked and when","body":"the message, ready to copy","url":"https://...","notBefore":"YYYY-MM-DD or leave out","counts":true}. Use "counts":false for a dated step that is not a message to someone.`,
    ].join("\n");
  }

  const addLog = (e) =>
    query("insert into portfolio.run_log (at, day, kind, lane, item_id, who, note, amount) values ($1, $2, $3, $4, $5, $6, $7, $8) returning id", [
      now(), riyadhDay(now()), e.kind, e.lane || null, e.itemId || null, e.who, e.note || null, e.amount ?? null,
    ]);

  // An event from outside: it is written down, and if somebody is now waiting for
  // the owner, answering them goes to the top of the queue until it is done.
  async function record({ kind, lane, who, note, amount, nextDate }) {
    const id = (await addLog({ kind, lane, who, note, amount })).rows[0].id;
    if (!NEXT_STEP[kind]) return;
    const early = kind === "interview" && nextDate ? riyadhDay(new Date(Date.parse(nextDate) - 2 * DAY)) : nextDate;
    await addItem(query, {
      slug: `next-${id}`, sort: 1, lane, title: `${NEXT_STEP[kind]} ${who}${kind === "interview" && nextDate ? ` (${nextDate})` : ""}`,
      why: `${note ? `${note} ` : ""}${kind === "offer" ? "Get the pay, role and start date in writing, and check the iqama or visa answer before you sign." : "They are waiting for you. This comes before anything new."}`,
      body: null, url: null, notBefore: early || null, counts: kind !== "interview",
    });
  }

  // ── mail ──────────────────────────────────────────────────────────────────
  // Sunday starts the Saudi week. A review day reads the numbers against the rules.
  const isReport = (s) => (s.plan.reviews || []).includes(s.today) || new Date(`${s.today}T12:00:00Z`).getUTCDay() === 0;

  function mailSubject(s, slot) {
    const title = s.next[0]?.title || "refill the queue";
    if (slot === "evening") return `Nothing sent yet today (day ${s.dayNo}): ${title}`;
    if (s.idle >= 2) return `${s.idle} days with nothing sent. One brings it back: ${title}`;
    return `Day ${s.dayNo} of ${s.length}, ${s.totals.sent} sent: ${title}`;
  }

  function mailHtml(s, slot, link) {
    const it = s.next[0];
    const where = s.over ? `The date passed ${s.over} days ago. It goes on until something is signed.` : `${s.left} days left.`;
    const lead =
      slot === "evening"
        ? "Nothing has been sent today. This one is ready, and it is enough for the day to count."
        : s.idle >= EASY_AFTER
          ? `${s.idle} days with nothing sent. Nothing is lost and nothing needs catching up. Send only this one today.`
          : `Day ${s.dayNo} of ${s.length}. ${where} Today needs ${s.goal}.`;
    const btn = `display:inline-block;background:#c2137f;color:#fff;text-decoration:none;font-weight:700;padding:13px 22px;border-radius:8px`;
    const h3 = (t) => `<h3 style="font-size:16px;margin:24px 0 6px">${esc(t)}</h3>`;
    const n = (lane, kind) => s.lanes.find((r) => r.lane === lane && r.kind === kind)?.n || 0;
    const soon = s.ahead.filter((d) => daysBetween(s.today, d.not_before) <= 7);
    const list = (rows) => `<ul style="margin:0;padding-inline-start:20px">${rows.map((x) => `<li dir="auto">${esc(x)}</li>`).join("")}</ul>`;
    return `<div style="font-family:Segoe UI,Tahoma,Arial,sans-serif;max-width:560px;margin:0 auto;color:#1b1420;font-size:16px;line-height:1.55">
<p>${esc(lead)}</p>
${it
  ? `<h2 style="font-size:20px;line-height:1.3;margin:20px 0 6px" dir="auto">${esc(it.title)}</h2>
${it.why ? `<p style="margin:0 0 12px;color:#5b5162" dir="auto">${esc(it.why)}</p>` : ""}
${it.body ? `<div dir="auto" style="white-space:pre-wrap;background:#f6f1f5;border-radius:8px;padding:14px 16px;margin:0 0 16px">${esc(it.body)}</div>` : ""}`
  : `<p><b>The queue is empty.</b> Ask Claude to refill it, and log anything you send yourself.</p>`}
<p><a href="${esc(link)}" style="${btn}">Open the page</a></p>
${s.due.length ? h3("Also due") + list(s.due.map((d) => d.title)) : ""}
${slot === "morning" && soon.length ? h3("This week") + list(soon.map((d) => `${d.not_before}: ${d.title}`)) : ""}
${slot === "morning" && isReport(s)
  ? h3((s.plan.reviews || []).includes(s.today) ? "Review day: the numbers against the rules" : "The week, by track") + list(s.plan.lanes.map((l) => `${l.name}: ${n(l.id, "sent")} sent, ${n(l.id, "reply")} replies, ${n(l.id, "interview")} interviews. ${l.rule}`))
    + h3("What was logged in the last 7 days") + list(s.log.filter((e) => daysBetween(e.day, s.today) < 7).map((e) => `${e.day} ${e.kind}: ${e.who}`).concat(s.week ? [] : ["Nothing was sent."]))
  : ""}
<p style="color:#5b5162;font-size:14px">Sent so far: ${s.totals.sent}. Last 7 days: ${s.week}. Replies: ${s.totals.reply}. Interviews: ${s.totals.interview}. Money received: ${s.totals.sar} SAR. Days with nothing sent: ${s.missed}.</p>
${s.queueDays < LOW_QUEUE_DAYS ? `<p style="font-size:14px"><b>The queue holds ${s.ready} actions, about ${s.queueDays} days.</b> Open the page, press "Copy for any assistant", paste it into Claude and write: refill my queue.</p>` : ""}
<p style="color:#5b5162;font-size:14px">Lost the thread? On the PC, open Claude in any session or account and write: <b>Until it lands, what is next?</b> On the phone, press "Copy for any assistant" on the page and paste it.</p>
</div>`;
  }

  // ── upkeep: closed jobs out, new jobs in ──────────────────────────────────
  // Needs no secret: it runs at most once every few hours, and it can only read
  // public job feeds and change the queue the same way for everyone.
  async function upkeep() {
    const plan = await kv("plan");
    if (!plan) return { status: "no plan" };
    const claim = await query(
      `insert into portfolio.run_kv (key, value, updated_at) values ('findClaim', '{}', $1)
       on conflict (key) do update set updated_at = excluded.updated_at where run_kv.updated_at < $1::timestamptz - make_interval(hours => $2)
       returning key`,
      [now(), FIND_EVERY_HOURS],
    );
    if (!claim.rows.length) return { status: "done recently" };
    const today = riyadhDay(now());
    const f = (await kv("finder")) || {};
    const boards = (await kv("boards")) || [];
    const [gone, res] = await Promise.all([
      (async () => {
        const rows = (await query("select id, url from portfolio.run_items where status = 'ready' and counts and url like 'https://%' and url not like 'https://wa.me/%' and (not_before is null or not_before <= $1::date + 3) order by sort, id limit 10", [today])).rows;
        const flags = await Promise.all(rows.map((i) => closed(i.url)));
        return rows.filter((_, k) => flags[k]);
      })(),
      boards.length ? find({ boards, cursor: f.cursor || 0 }) : { found: [], read: 0, cursor: 0 },
    ]);
    // A failing network must not empty the queue: more than half gone at once is not believed.
    let removed = 0;
    if (gone.length <= 5) for (const i of gone) removed += (await query("update portfolio.run_items set status = 'skipped', reason = $2, done_at = $3 where id = $1 and status = 'ready' returning id", [i.id, `The job page is gone (checked ${today}).`, now()])).rows.length;
    const waiting = (await query("select slug, title from portfolio.run_items where status = 'ready' and counts")).rows;
    const cap = newPerDay(Math.floor(waiting.length / Math.max(plan.target, 1)));
    // One open job per company at a time.
    const taken = new Set(waiting.map((i) => i.title.split(/[,:]/)[0].trim().toLowerCase()));
    let added = f.day === today ? f.added || 0 : 0, fresh = 0;
    // New jobs go right behind the next three, so they are not old when their turn comes.
    const spot = (await query("select sort from portfolio.run_items where status = 'ready' and counts and (not_before is null or not_before <= $1::date) order by sort, id offset 3 limit 1", [today])).rows[0]?.sort ?? 1000;
    for (const j of res.found) {
      if (added >= cap) break;
      if (taken.has(j.company.trim().toLowerCase())) continue;
      const t = plan.templates?.[j.country] || null;
      const place = { uae: "UAE", ie: "Ireland", ksa: "Saudi Arabia" }[j.country];
      if ((await query("select 1 from portfolio.run_items where url = $1 or url like $1 || '-%' limit 1", [j.url])).rows.length) continue;
      const ok = await addItem(query, cleanItem({
        slug: `auto-${j.key}`.slice(0, 80), lane: j.country, sort: spot + 1, url: j.url,
        title: `${j.company}, ${place}: ${j.title}`,
        why: `Found automatically on ${today}. ${j.years === null ? "The page names no years of experience." : `Asks for about ${j.years} years.`} Nobody has checked it yet: read the page for nationality, years and visa before you apply. Skip it if it does not fit.`,
        body: t && t.replaceAll("{role}", j.title).replaceAll("{company}", j.company),
      }));
      if (ok.rows.length) { added++; fresh++; taken.add(j.company.trim().toLowerCase()); }
    }
    await setKv("finder", { at: now().toISOString(), cursor: res.cursor, day: today, added });
    return { status: "ok", read: res.read, added: fresh, removed };
  }

  // One mail per slot per day whoever calls, so the route needs no secret: the
  // worst a stranger can do is trigger the mail that was going out anyway.
  async function runSlot(slot) {
    const h = riyadhHour(now());
    if (slot === "morning" ? h < 12 || h > 17 : h < 19 || h > 23) return { status: "outside hours" };
    const s = await state();
    if (s.empty) return { status: "no plan" };
    if (s.contract) return { status: "landed" };
    if (s.today < s.plan.start) return { status: "not started" };
    if (slot === "evening" && s.sentToday > 0) return { status: "already sent today" };
    const key = `mail:${slot}:${s.today}`;
    // Claim the slot; a failed one, or one stuck for 10 minutes, may be claimed again.
    const claim = await query(
      `insert into portfolio.run_kv (key, value, updated_at) values ($1, '{"s":"sending"}', $2)
       on conflict (key) do update set value = excluded.value, updated_at = excluded.updated_at
       where run_kv.value->>'s' = 'failed' or (run_kv.value->>'s' = 'sending' and run_kv.updated_at < $2::timestamptz - interval '10 minutes')
       returning key`,
      [key, now()],
    );
    if (!claim.rows.length) return { status: "already mailed" };
    try {
      const link = `${baseUrl}/run/enter?t=${await newToken("link", LINK_HOURS * 3600000)}`;
      const res = await sendMail({
        event: `portfolio.owner.run_${slot}`,
        to: ownerEmail,
        subject: mailSubject(s, slot),
        html: mailHtml(s, slot, link),
      });
      if (res?.status !== "sent") throw new Error(`gateway: ${res?.status || "no answer"}`);
      await setKv(key, { s: "sent" });
      await setKv("lastMail", { at: now().toISOString(), slot, ok: true });
      return { status: "sent" };
    } catch (e) {
      await setKv(key, { s: "failed" });
      await setKv("lastMail", { at: now().toISOString(), slot, ok: false });
      throw e;
    }
  }

  // ── routes ────────────────────────────────────────────────────────────────
  const r = express.Router();
  r.use((req, res, next) => {
    const nonce = crypto.randomBytes(16).toString("base64");
    res.locals.nonce = nonce;
    res.set({
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow",
      // Not "no-referrer": that makes browsers send "Origin: null" on our own sign-in form.
      "Referrer-Policy": "same-origin",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": `default-src 'none'; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'; img-src 'self' data:; manifest-src 'self'; font-src https://fonts.gstatic.com; style-src 'nonce-${nonce}' https://fonts.googleapis.com; script-src 'nonce-${nonce}'`,
    });
    if (req.method !== "GET" && req.headers.origin && req.headers.origin !== new URL(baseUrl).origin) return res.status(403).json({ error: "Wrong origin" });
    next();
  });
  const wrap = (fn) => (req, res) =>
    fn(req, res).catch((e) => {
      console.error("[run]", e.message);
      if (!res.headersSent) res.status(500).json({ error: "Something failed on the server. Nothing was saved. Try again." });
    });
  const authed = (fn) => wrap(async (req, res) => ((await signedIn(req)) ? fn(req, res) : res.status(401).json({ error: "Signed out. Reload the page." })));
  const bad = (res, error) => res.status(400).json({ error });
  const ok = async (res) => res.json(await state());

  // Home screen install. "standalone" opens it without tabs or an address bar.
  // Same scope and browser as the sign-in, so the session carries over.
  r.get("/app.webmanifest", (_req, res) =>
    res.type("application/manifest+json").send(JSON.stringify({
      name: "Until it lands", short_name: "Send one", id: "/run", start_url: "/run", scope: "/run", display: "standalone",
      background_color: "#130f16", theme_color: "#130f16",
      icons: [192, 512].flatMap((n) => ["any", "maskable"].map((purpose) => ({ src: `/run/icon-${n}.png`, sizes: `${n}x${n}`, type: "image/png", purpose }))),
    })));
  for (const [n, data] of [[192, icon192], [512, icon512]]) r.get(`/icon-${n}.png`, (_req, res) => res.type("png").send(Buffer.from(data, "base64")));

  r.get("/", wrap(async (req, res) => res.type("html").send((await signedIn(req)) ? runPage(res.locals.nonce) : loginPage(res.locals.nonce))));

  r.post("/login", wrap(async (req, res) => {
    // At most one link a minute and ten a day, counted in the database.
    const c = await query("select count(*) filter (where created_at > now() - interval '1 minute')::int as m, count(*)::int as d from portfolio.run_auth where kind = 'link' and created_at > now() - interval '1 day'");
    if (c.rows[0].m > 0 || c.rows[0].d >= 10) return res.status(429).json({ error: "A link was just sent. Check your inbox, or wait a minute." });
    const link = `${baseUrl}/run/enter?t=${await newToken("link", 24 * 3600000)}`;
    const out = await sendMail({ event: "portfolio.owner.run_login", to: ownerEmail, subject: "Your sign-in link", html: `<p>Open this link to sign in. It works once, for 24 hours. Open it on the phone or computer you want to use.</p><p><a href="${esc(link)}">Sign in</a></p>` });
    if (out?.status !== "sent") throw new Error(`gateway: ${out?.status || "no answer"}`);
    res.json({ ok: true });
  }));

  // The link opens a page with a button: mail scanners that follow links
  // would otherwise use it up.
  r.get("/enter", wrap(async (req, res) => {
    if (await signedIn(req)) return res.redirect(303, "/run");
    res.type("html").send(enterPage(res.locals.nonce, /^[\w-]{20,}$/.test(req.query.t || "") ? req.query.t : ""));
  }));
  r.post("/enter", express.urlencoded({ extended: false, limit: "2kb" }), wrap(async (req, res) => {
    const u = await query("update portfolio.run_auth set used_at = $2 where hash = $1 and kind = 'link' and used_at is null and expires_at > $2 returning hash", [hash(String(req.body?.t || "")), now()]);
    if (!u.rows.length) return res.status(401).type("html").send(loginPage(res.locals.nonce, "That link was already used or has expired. Ask for a new one."));
    const token = await newToken("session", SESSION_DAYS * DAY);
    res.set("Set-Cookie", `${COOKIE}=${token}; Path=/run; Max-Age=${SESSION_DAYS * 86400}; HttpOnly; SameSite=Lax${baseUrl.startsWith("https") ? "; Secure" : ""}`);
    res.redirect(303, "/run");
  }));

  r.get("/state", authed(async (_req, res) => ok(res)));

  r.post("/item/:id/sent", authed(async (req, res) => {
    const u = await query("update portfolio.run_items set status = 'sent', done_at = $2 where id = $1 and status = 'ready' returning id, lane, title, counts", [Number(req.params.id) || 0, now()]);
    if (!u.rows.length) return bad(res, "That one is already handled.");
    await addLog({ kind: u.rows[0].counts ? "sent" : "task", lane: u.rows[0].lane, itemId: u.rows[0].id, who: u.rows[0].title });
    return ok(res);
  }));

  // A dated step can move by a week. A message to someone cannot: it is sent or skipped.
  r.post("/item/:id/later", authed(async (req, res) => {
    const u = await query("update portfolio.run_items set not_before = $2::date + 7 where id = $1 and status = 'ready' and not counts returning id", [Number(req.params.id) || 0, riyadhDay(now())]);
    if (!u.rows.length) return bad(res, "Only a dated step can wait a week.");
    return ok(res);
  }));

  r.post("/item/:id/skip", authed(async (req, res) => {
    const reason = text(req.body?.reason, 300);
    if (reason.length < 5) return bad(res, "Write why, in a few words.");
    const s = await query("select count(*)::int as n from portfolio.run_log where kind = 'skip' and day = $1 and not void", [riyadhDay(now())]);
    if (s.rows[0].n >= MAX_SKIPS) return bad(res, `${MAX_SKIPS} skips is the limit for one day. Send this one, or log something else you sent.`);
    const u = await query("update portfolio.run_items set status = 'skipped', reason = $2, done_at = $3 where id = $1 and status = 'ready' returning id, lane, title", [Number(req.params.id) || 0, reason, now()]);
    if (!u.rows.length) return bad(res, "That one is already handled.");
    await addLog({ kind: "skip", lane: u.rows[0].lane, itemId: u.rows[0].id, who: u.rows[0].title, note: reason });
    return ok(res);
  }));

  r.post("/log", authed(async (req, res) => {
    const kind = req.body?.kind;
    if (!LOG_KINDS.has(kind)) return bad(res, "Choose what happened.");
    const who = text(req.body.who, 160);
    if (who.length < 2) return bad(res, "Write the name of the person or company.");
    const plan = await kv("plan");
    const lane = plan?.lanes?.some((l) => l.id === req.body.lane) ? req.body.lane : null;
    if (!lane) return bad(res, "Choose where it belongs.");
    const note = text(req.body.note, 1000);
    const amount = req.body.amount === "" || req.body.amount == null ? null : Number(req.body.amount);
    if (amount !== null && !(amount > 0 && amount < 1e8)) return bad(res, "The amount must be a number above zero.");
    if (kind === "payment" && amount === null) return bad(res, "Write how much was received, in SAR.");
    if (kind === "contract" && (amount === null || note.length < 10)) return bad(res, "A contract needs the pay and a line with the role and start date.");
    const nextDate = /^\d{4}-\d\d-\d\d$/.test(req.body.nextDate || "") && !isNaN(Date.parse(req.body.nextDate)) ? req.body.nextDate : null;
    await record({ kind, lane, who, note, amount, nextDate });
    return ok(res);
  }));

  r.post("/log/:id/undo", authed(async (req, res) => {
    const u = await query("update portfolio.run_log set void = true where id = $1 and not void returning id, item_id, kind", [Number(req.params.id) || 0]);
    if (!u.rows.length) return bad(res, "Already undone.");
    // The action goes back to the queue, so an undo never hides one.
    if (u.rows[0].item_id && ["sent", "skip", "task"].includes(u.rows[0].kind)) await query("update portfolio.run_items set status = 'ready', reason = null, done_at = null where id = $1", [u.rows[0].item_id]);
    if (NEXT_STEP[u.rows[0].kind]) await query("update portfolio.run_items set status = 'skipped', reason = 'The event was undone.', done_at = $2 where slug = $1 and status = 'ready'", [`next-${u.rows[0].id}`, now()]);
    return ok(res);
  }));

  r.post("/idea", authed(async (req, res) => {
    const who = text(req.body?.text, 300);
    if (who.length < 3) return bad(res, "Write the idea first.");
    await addLog({ kind: "idea", who });
    return ok(res);
  }));

  // Claude prepares new actions as JSON; the owner pastes them here.
  r.post("/import", authed(async (req, res) => {
    let items;
    try {
      items = JSON.parse(req.body?.json || "");
      items = Array.isArray(items) ? items : items.items;
    } catch {
      return bad(res, "That is not the text Claude gave you. Copy all of it and try again.");
    }
    if (!Array.isArray(items) || !items.length || items.length > 200) return bad(res, "No actions found in that text.");
    const plan = await kv("plan");
    const rows = items.map(cleanItem);
    if (rows.some((i) => !i || !plan?.lanes?.some((l) => l.id === i.lane))) return bad(res, "One of the actions has no title or an unknown group. Ask Claude to fix it.");
    for (const i of rows) await addItem(query, i);
    return ok(res);
  }));

  r.get("/brief", authed(async (_req, res) => { const s = await state(); res.type("text/plain").send(s.empty ? "No plan loaded yet." : brief(s)); }));
  r.get("/cron/find", wrap(async (_req, res) => res.json(await upkeep())));
  for (const slot of ["morning", "evening"]) r.get(`/cron/${slot}`, wrap(async (_req, res) => res.json(await runSlot(slot))));

  return { router: r, state, runSlot, upkeep, brief, record };
}

export function cleanItem(i) {
  const title = text(i?.title, 200);
  const lane = text(i?.lane, 40);
  if (!title || !lane) return null;
  return {
    slug: text(i.slug, 80) || null, lane, title, why: text(i.why, 600) || null, body: text(i.body, 4000) || null,
    url: safeUrl(text(i.url, 12000)), sort: Number.isInteger(i.sort) ? i.sort : 1000,
    notBefore: /^\d{4}-\d\d-\d\d$/.test(i.notBefore || "") ? i.notBefore : null,
    counts: i.counts !== false,
  };
}

/** Adds one action. The same slug twice is ignored, so an import is repeatable. */
export const addItem = (query, i) =>
  query(
    `insert into portfolio.run_items (slug, sort, lane, title, why, body, url, not_before, counts) values ($1, $2, $3, $4, $5, $6, $7, $8, $9) on conflict (slug) do nothing returning id`,
    [i.slug, i.sort, i.lane, i.title, i.why, i.body, i.url, i.notBefore, i.counts !== false],
  );
