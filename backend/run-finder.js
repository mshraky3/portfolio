// Two jobs that keep the queue alive with nobody at the keyboard:
//  - read public hiring feeds, a slice of boards at a time, and return matches
//  - tell whether a job in the queue has been taken down
// The list of boards and all message texts live in the database.

const COUNTRY = [
  ["uae", /\b(uae|u\.a\.e|united arab emirates|dubai|abu dhabi|sharjah)\b/i],
  ["ksa", /\b(saudi arabia|ksa|riyadh|jeddah|dammam|khobar|dhahran)\b/i],
  ["ie", /\b(ireland|dublin|cork|galway|limerick)\b/i],
];
const NOT_IRELAND = /northern ireland|belfast|dublin,? (oh|ca|ohio|california)|new york/i;
const TITLE = /(software|developer|programmer|full[\s-]?stack|front[\s-]?end|back[\s-]?end|web engineer|react|node\.?js|site reliability|application engineer|ai engineer|integration engineer|implementation engineer|solutions engineer|support engineer|\berp\b|power platform)/i;
const NOT_TITLE = /(senior|\bsr\.?\b|staff|principal|\blead\b|manager|director|head of|vice president|architect|chief|sales|account executive|account manager|engineer 3|recruit|marketing|mechanical|civil|electrical|\biii\b|\biv\b|expert|distinguished|intern\b|internship|apprentice)/i;
const JUNIOR = /(graduate|junior|\bjr\b|entry|associate|new grad|early career|202[78]|\bi\b|engineer 1)/i;
const NATIONALS = /(uae|emirati|saudi|gcc|eu) nationals? only|(only|exclusively) (open )?(to|for) (uae|emirati|saudi) nationals?|must be an? (uae|emirati|saudi) national|emiratis? only|saudis? only/i;
const NO_VISA = /without (the need for |requiring )?(visa |employer |company )*sponsorship|(no|not|unable to|cannot|can't) (offer|provide|provided|sponsor)[^.]{0,30}(visa|sponsor|work permit)/i;

export const countryOf = (loc) => {
  const c = COUNTRY.find(([, re]) => re.test(loc || ""))?.[0] || null;
  return c === "ie" && NOT_IRELAND.test(loc) ? null : c;
};
const plain = (h) => String(h || "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/<[^>]+>/g, " ").replace(/&nbsp;|&#160;/g, " ").replace(/\s+/g, " ").trim();
const name = (b) => b.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

/** Years asked for, the highest first number in "3+ years", "2-4 years of experience". */
export function yearsAsked(t) {
  const n = [...t.matchAll(/(\d{1,2})\s*\+?\s*(?:(?:-|–|to)\s*\d{1,2}\s*\+?\s*)?(?:years?|yrs)[^.]{0,60}?(?:experience|work|develop|engineer|industry|hands)/gi)].map((m) => +m[1]).filter((x) => x < 20);
  return n.length ? Math.max(...n) : null;
}

/** Keeps a job only if its level and its wording leave the door open. */
export function fits({ title, text, country }) {
  if (!country || !TITLE.test(title) || NOT_TITLE.test(title)) return false;
  if (NATIONALS.test(text) || (country !== "ksa" && NO_VISA.test(text))) return false;
  const y = yearsAsked(text);
  return y === null ? JUNIOR.test(title) : y <= 3;
}

const titleOk = (t, loc) => countryOf(loc) && TITLE.test(t) && !NOT_TITLE.test(t);

const READ = {
  async gh(b, get) {
    const base = `https://boards-api.greenhouse.io/v1/boards/${b}/jobs`;
    const hits = ((await get(base))?.jobs || []).filter((j) => titleOk(j.title, j.location?.name)).slice(0, 8);
    return Promise.all(hits.map(async (j) => ({ key: `gh-${b}-${j.id}`, company: j.company_name || name(b), title: j.title, place: j.location.name, url: j.absolute_url, text: plain(plain((await get(`${base}/${j.id}`))?.content)) })));
  },
  async ab(b, get) {
    return ((await get(`https://api.ashbyhq.com/posting-api/job-board/${b}`))?.jobs || [])
      .map((j) => ({ key: `ab-${b}-${j.id}`, company: name(b), title: j.title, place: [j.location, ...(j.secondaryLocations || []).map((l) => l.location)].join("; "), url: j.jobUrl, text: plain(j.descriptionPlain) }))
      .filter((j) => titleOk(j.title, j.place));
  },
  async lv(b, get) {
    const d = await get(`https://api.lever.co/v0/postings/${b}?mode=json`);
    return (Array.isArray(d) ? d : [])
      .map((j) => ({ key: `lv-${b}-${j.id}`, company: name(b), title: j.text, place: j.categories?.location || "", url: j.hostedUrl, text: plain([j.descriptionPlain, ...(j.lists || []).map((l) => l.content), j.additionalPlain].join(" ")) }))
      .filter((j) => titleOk(j.title, j.place));
  },
  async sr(b, get) {
    const base = `https://api.smartrecruiters.com/v1/companies/${b}/postings`;
    const lists = await Promise.all(["ae", "sa", "ie"].map((c) => get(`${base}?country=${c}&limit=100`)));
    const hits = lists.flatMap((l) => l?.content || []).map((j) => ({ ...j, place: `${j.location?.city || ""}, ${{ ae: "UAE", sa: "Saudi Arabia", ie: "Ireland" }[j.location?.country] || ""}` })).filter((j) => titleOk(j.name, j.place)).slice(0, 8);
    return Promise.all(hits.map(async (j) => {
      const s = (await get(`${base}/${j.id}`))?.jobAd?.sections || {};
      return { key: `sr-${j.id}`, company: j.company?.name || name(b), title: j.name, place: j.place, url: `https://jobs.smartrecruiters.com/${b}/${j.id}`, text: plain(Object.values(s).map((x) => x?.text).join(" ")) };
    }));
  },
};

// Nothing waits past `end`: the host stops a long call without saving anything.
const getter = (end) => async (url) => {
  try {
    const ms = Math.min(4000, end + 1000 - Date.now());
    if (ms <= 0) return null;
    const r = await fetch(url, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(ms) });
    return r.ok ? await r.json() : null;
  } catch { return null; }
};

/** Reads boards from `cursor` on until the time is used up. Returns matches and where to go on. */
export async function findJobs({ boards, cursor = 0, budgetMs = 5500, get }) {
  const end = Date.now() + budgetMs, found = [];
  get ||= getter(end);
  let taken = 0;
  await Promise.all(Array.from({ length: 12 }, async () => {
    while (taken < boards.length && Date.now() < end) {
      const [src, b] = boards[(cursor + taken++) % boards.length].split(":");
      try {
        for (const j of (await READ[src]?.(b, get)) || []) {
          const country = countryOf(j.place);
          if (fits({ ...j, country })) found.push({ ...j, country, years: yearsAsked(j.text), text: undefined });
        }
      } catch (e) { console.error("[run] board", src, b, e.message); }
    }
  }));
  return { found, read: taken, cursor: boards.length ? (cursor + taken) % boards.length : 0 };
}

/** The address that answers truthfully for a job page; many pages say 200 for a closed job. */
export function checkUrl(url) {
  let m;
  if ((m = /jobs\.ashbyhq\.com\/([^/?#]+)\/([\w-]{36})/i.exec(url))) return { list: `https://api.ashbyhq.com/posting-api/job-board/${m[1]}`, id: m[2] };
  if ((m = /greenhouse\.io\/([^/?#]+)\/jobs\/(\d+)/i.exec(url))) return { url: `https://boards-api.greenhouse.io/v1/boards/${m[1]}/jobs/${m[2]}` };
  if ((m = /jobs\.lever\.co\/([^/?#]+)\/([\w-]{36})/i.exec(url))) return { url: `https://api.lever.co/v0/postings/${m[1]}/${m[2]}` };
  if ((m = /jobs\.smartrecruiters\.com\/([^/?#]+)\/(\d+)/i.exec(url))) return { url: `https://api.smartrecruiters.com/v1/companies/${m[1]}/postings/${m[2]}`, active: true };
  return { url };
}

/** True only on a clear answer that the job is gone. No answer, or a refusal, is not one. */
export async function isClosed(url, doFetch = fetch) {
  if (!/^https:\/\//i.test(url || "") || /^https:\/\/(wa\.me|api\.whatsapp\.com|www\.linkedin\.com)\//i.test(url)) return false;
  const c = checkUrl(url);
  try {
    const r = await doFetch(c.list || c.url, { redirect: "follow", headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131 Safari/537.36" }, signal: AbortSignal.timeout(5000) });
    if (c.list) { if (!r.ok) return false; const jobs = (await r.json()).jobs; return Array.isArray(jobs) && jobs.length > 0 && !jobs.some((j) => j.id === c.id); }
    if (r.status === 404 || r.status === 410) return true;
    if (c.active && r.ok) return (await r.json()).active === false;
    await r.body?.cancel();
    return false;
  } catch { return false; }
}
