// Refreshes src/data/github.json from the public contribution calendar on GitHub.
// Run by hand before a release: npm run data:github
import { writeFileSync } from "node:fs";

const USER = "mshraky3";
const res = await fetch(`https://github.com/users/${USER}/contributions`, { headers: { "X-Requested-With": "XMLHttpRequest" } });
if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
const html = await res.text();

const tips = new Map([...html.matchAll(/<tool-tip[^>]*for="([^"]+)"[^>]*>\s*(No|[\d,]+) contribution/g)].map((m) => [m[1], m[2] === "No" ? 0 : Number(m[2].replace(/,/g, ""))]));
const days = [...html.matchAll(/<td[^>]*data-date="([\d-]+)"[^>]*>/g)]
  .map((m) => ({ date: m[1], count: tips.get(/ id="([^"]+)"/.exec(m[0])?.[1]) }))
  .filter((d) => d.count !== undefined)
  .sort((a, b) => a.date.localeCompare(b.date));
const total = Number(/([\d,]+)\s+contributions/.exec(html)?.[1].replace(/,/g, ""));
if (days.length < 360 || !total) throw new Error("The page layout changed; nothing was written");

const out = { user: USER, total, from: days[0].date, to: days.at(-1).date, counts: days.map((d) => d.count) };
writeFileSync(new URL("../src/data/github.json", import.meta.url), JSON.stringify(out) + "\n");
console.log(`${days.length} days, ${total} contributions, ${out.from} to ${out.to}, sum ${out.counts.reduce((a, b) => a + b, 0)}, busiest ${Math.max(...out.counts)}, active ${out.counts.filter(Boolean).length}`);
