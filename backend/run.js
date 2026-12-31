// A private daily page for the owner, plus the two e-mails that go with it.
// Everything personal (plan, contacts, messages) lives in the database, because
// this repository is public.
//
// Rules the server enforces, so the page cannot be talked out of them:
//  - a day counts only when something was sent to a named person or company
//  - there is no pause, delete or "done for today" route
//  - only a logged contract ends the run
//  - at most MAX_SKIPS skips a day, each with a reason
//
// Sign-in: a one-time link mailed to the owner's address. No password exists.
import crypto from "node:crypto";
import express from "express";
import { runPage, enterPage, loginPage } from "./run-page.js";
import { icon192, icon512 } from "./run-icon.js";

const DAY = 86400000;
const MAX_SKIPS = 3;
const LINK_HOURS = 72;
const SESSION_DAYS = 200;
const COOKIE = "run_s";
const LOG_KINDS = new Set(["sent", "reply", "interview", "offer", "payment", "contract"]);

const hash = (t) => crypto.createHash("sha256").update(t).digest("hex");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const text = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const safeUrl = (u) => (/^(https?:\/\/|mailto:|tel:)/i.test(u || "") ? u : null);

export const riyadhDay = (d) => new Date(d.getTime() + 3 * 3600000).toISOString().slice(0, 10);
const riyadhHour = (d) => new Date(d.getTime() + 3 * 3600000).getUTCHours();
const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);

export function createRun({ query, sendMail, ownerEmail, baseUrl, now = () => new Date() }) {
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

  async function nextItems(limit) {
    const r = await query(
      `select id, lane, title, why, body, url, not_before::text as not_before from portfolio.run_items
       where status = 'ready' and (not_before is null or not_before <= $1::date)
       order by sort, id limit $2`,
      [riyadhDay(now()), limit],
    );
    return r.rows;
  }

  async function state() {
    const plan = await kv("plan");
    if (!plan) return { empty: true };
    const today = riyadhDay(now());
    const [next, days, lanes, log, ready, ideas, mail, contract] = await Promise.all([
      nextItems(4),
      query("select day::text as day, count(*)::int as n from portfolio.run_log where kind = 'sent' and not void group by day order by day"),
      query("select lane, kind, count(*)::int as n, coalesce(sum(amount), 0)::float as sar from portfolio.run_log where not void group by lane, kind"),
      query("select id, at, day::text as day, kind, lane, who, note, amount::float as amount from portfolio.run_log where not void and kind <> 'idea' order by id desc limit 40"),
      query("select count(*)::int as n from portfolio.run_items where status = 'ready'"),
      query("select id, who, day::text as day from portfolio.run_log where kind = 'idea' and not void order by id desc limit 30"),
      kv("lastMail"),
      query("select who, note, amount::float as amount, day::text as day from portfolio.run_log where kind = 'contract' and not void order by id limit 1"),
    ]);
    const byDay = Object.fromEntries(days.rows.map((d) => [d.day, d.n]));
    const total = (k) => lanes.rows.filter((r) => r.kind === k).reduce((a, r) => a + r.n, 0);
    const length = daysBetween(plan.start, plan.end) + 1;
    const dayNo = Math.min(Math.max(daysBetween(plan.start, today) + 1, 0), length);
    const weekAgo = riyadhDay(new Date(now().getTime() - 6 * DAY));
    const past = Array.from({ length: Math.max(dayNo - 1, 0) }, (_, i) => riyadhDay(new Date(Date.parse(plan.start) + i * DAY)));
    const goal = today >= plan.targetFrom ? plan.target : plan.floor;
    return {
      plan,
      today,
      dayNo,
      length,
      left: Math.max(daysBetween(today, plan.end), 0),
      goal,
      sentToday: byDay[today] || 0,
      byDay,
      missed: past.filter((d) => !byDay[d]).length,
      week: days.rows.filter((d) => d.day >= weekAgo && d.day <= today).reduce((a, d) => a + d.n, 0),
      totals: {
        sent: total("sent"),
        reply: total("reply"),
        interview: total("interview"),
        offer: total("offer"),
        sar: lanes.rows.filter((r) => r.kind === "payment").reduce((a, r) => a + r.sar, 0),
      },
      lanes: lanes.rows,
      next,
      ready: ready.rows[0].n,
      skipsLeft: Math.max(MAX_SKIPS - log.rows.filter((r) => r.kind === "skip" && r.day === today).length, 0),
      log: log.rows,
      ideas: ideas.rows,
      lastMail: mail,
      contract: contract.rows[0] || null,
      nextReview: (plan.reviews || []).find((d) => d >= today) || null,
    };
  }

  const addLog = (e) =>
    query("insert into portfolio.run_log (at, day, kind, lane, item_id, who, note, amount) values ($1, $2, $3, $4, $5, $6, $7, $8) returning id", [
      now(), riyadhDay(now()), e.kind, e.lane || null, e.itemId || null, e.who, e.note || null, e.amount ?? null,
    ]);

  // ── mail ──────────────────────────────────────────────────────────────────
  function mailHtml(s, slot, link) {
    const it = s.next[0];
    const lead =
      slot === "evening"
        ? "Nothing has been sent today. This one is ready, and it is enough for the day to count."
        : `Day ${s.dayNo} of ${s.length}. ${s.left} days left. Today needs ${s.goal}.`;
    const btn = `display:inline-block;background:#c2137f;color:#fff;text-decoration:none;font-weight:700;padding:13px 22px;border-radius:8px`;
    return `<div style="font-family:Segoe UI,Tahoma,Arial,sans-serif;max-width:560px;margin:0 auto;color:#1b1420;font-size:16px;line-height:1.55">
<p>${esc(lead)}</p>
${it
  ? `<h2 style="font-size:20px;line-height:1.3;margin:20px 0 6px" dir="auto">${esc(it.title)}</h2>
${it.why ? `<p style="margin:0 0 12px;color:#5b5162" dir="auto">${esc(it.why)}</p>` : ""}
${it.body ? `<div dir="auto" style="white-space:pre-wrap;background:#f6f1f5;border-radius:8px;padding:14px 16px;margin:0 0 16px">${esc(it.body)}</div>` : ""}`
  : `<p><b>The queue is empty.</b> Ask Claude to refill it, and log anything you send yourself.</p>`}
<p><a href="${esc(link)}" style="${btn}">Open the page</a></p>
<p style="color:#5b5162;font-size:14px">Sent so far: ${s.totals.sent}. Last 7 days: ${s.week}. Replies: ${s.totals.reply}. Interviews: ${s.totals.interview}. Money received: ${s.totals.sar} SAR. Days with nothing sent: ${s.missed}.</p>
${s.ready < 10 ? `<p style="font-size:14px"><b>Only ${s.ready} left in the queue.</b> Ask Claude to add more.</p>` : ""}
</div>`;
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
      const title = s.next[0]?.title || "refill the queue";
      const res = await sendMail({
        event: `portfolio.owner.run_${slot}`,
        to: ownerEmail,
        subject: slot === "evening" ? `Nothing sent yet today (day ${s.dayNo} of ${s.length}): ${title}` : `Day ${s.dayNo} of ${s.length}, ${s.totals.sent} sent: ${title}`,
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
    const u = await query("update portfolio.run_items set status = 'sent', done_at = $2 where id = $1 and status = 'ready' returning id, lane, title", [Number(req.params.id) || 0, now()]);
    if (!u.rows.length) return bad(res, "That one is already handled.");
    await addLog({ kind: "sent", lane: u.rows[0].lane, itemId: u.rows[0].id, who: u.rows[0].title });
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
    await addLog({ kind, lane, who, note, amount });
    return ok(res);
  }));

  r.post("/log/:id/undo", authed(async (req, res) => {
    const u = await query("update portfolio.run_log set void = true where id = $1 and not void returning item_id, kind", [Number(req.params.id) || 0]);
    if (!u.rows.length) return bad(res, "Already undone.");
    // The action goes back to the queue, so an undo never hides one.
    if (u.rows[0].item_id && ["sent", "skip"].includes(u.rows[0].kind)) await query("update portfolio.run_items set status = 'ready', reason = null, done_at = null where id = $1", [u.rows[0].item_id]);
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

  for (const slot of ["morning", "evening"]) r.get(`/cron/${slot}`, wrap(async (_req, res) => res.json(await runSlot(slot))));

  return { router: r, state, runSlot };
}

export function cleanItem(i) {
  const title = text(i?.title, 200);
  const lane = text(i?.lane, 40);
  if (!title || !lane) return null;
  return {
    slug: text(i.slug, 80) || null, lane, title, why: text(i.why, 600) || null, body: text(i.body, 4000) || null,
    url: safeUrl(text(i.url, 12000)), sort: Number.isInteger(i.sort) ? i.sort : 1000,
    notBefore: /^\d{4}-\d\d-\d\d$/.test(i.notBefore || "") ? i.notBefore : null,
  };
}

/** Adds one action. The same slug twice is ignored, so an import is repeatable. */
export const addItem = (query, i) =>
  query(
    `insert into portfolio.run_items (slug, sort, lane, title, why, body, url, not_before) values ($1, $2, $3, $4, $5, $6, $7, $8) on conflict (slug) do nothing`,
    [i.slug, i.sort, i.lane, i.title, i.why, i.body, i.url, i.notBefore],
  );
