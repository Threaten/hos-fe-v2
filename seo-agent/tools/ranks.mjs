#!/usr/bin/env node
// Daily Google positions for every target keyword, with the trend and the page Google shows.
// Usage: node ranks.mjs            report + save today's snapshot to state/ranks.csv (once a day)
//        node ranks.mjs history <keyword>   every saved snapshot of one keyword
// Positions come from Search Console (last 7 days of data, which lags about 3 days).
// A keyword is matched with and without accents, and "sài gòn" / "saigon" count as "tphcm". The ACCENT GAP
// section then splits each pair again: Google ranks "học bartender" and "hoc bartender" separately.
import fs from "node:fs";
import path from "node:path";
import { call, day, gscConfigured, GSC_SITE } from "./gsc-lib.mjs";
import { SITE_URL, STATE, fold, keywordTargets } from "./siteconf.mjs";

if (!gscConfigured()) {
  console.log("Search Console is not configured (GSC_KEY_FILE / GSC_SITE): no positions this run.");
  process.exit(0);
}

const CSV = path.join(STATE, "ranks.csv");
const HEADER = "date,keyword,position,impressions,clicks,page";
// "/path" on the main site; "host/path" on another host of the same property (e.g. a branch subdomain).
const MAIN_HOST = SITE_URL ? new URL(SITE_URL).hostname : "";
const pathOf = (url) => {
  try {
    const u = new URL(url);
    const p = u.pathname.replace(/\/$/, "") || "/";
    return !MAIN_HOST || u.hostname === MAIN_HOST ? p : `${u.hostname}${p === "/" ? "" : p}`;
  } catch {
    return url;
  }
};

async function window(fromOffset, toOffset) {
  const out = [];
  for (let startRow = 0; ; startRow += 5000) {
    const { rows = [] } = await call(
      `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(GSC_SITE)}/searchAnalytics/query`,
      { startDate: day(fromOffset), endDate: day(toOffset), dimensions: ["query", "page"], rowLimit: 5000, startRow },
    );
    out.push(...rows);
    if (rows.length < 5000) break;
  }
  return out;
}

/** query rows → Map(folded query → { position (impression-weighted), impressions, clicks, page with most impressions }) */
function byQuery(rows, key = fold) {
  const m = new Map();
  for (const r of rows) {
    const q = key(r.keys[0]);
    const e = m.get(q) ?? { impressions: 0, clicks: 0, weighted: 0, pages: new Map() };
    e.impressions += r.impressions;
    e.clicks += r.clicks;
    e.weighted += r.position * r.impressions;
    e.pages.set(pathOf(r.keys[1]), (e.pages.get(pathOf(r.keys[1])) ?? 0) + r.impressions);
    m.set(q, e);
  }
  for (const e of m.values()) {
    e.position = e.weighted / e.impressions;
    e.page = [...e.pages.entries()].sort((a, b) => b[1] - a[1])[0][0];
  }
  return m;
}

function readCsv() {
  if (!fs.existsSync(CSV)) return [];
  return fs.readFileSync(CSV, "utf8").trim().split("\n").slice(1).map((l) => {
    const [date, keyword, position, impressions, clicks, page] = l.split(",");
    return { date, keyword, position: position === "" ? null : Number(position), impressions: Number(impressions), clicks: Number(clicks), page };
  });
}

const [cmd, ...rest] = process.argv.slice(2);
if (cmd === "history") {
  const k = fold(rest.join(" "));
  for (const r of readCsv().filter((r) => fold(r.keyword) === k)) console.log(`${r.date}  pos=${r.position ?? "-"}  impr=${r.impressions}  clicks=${r.clicks}  ${r.page}`);
  process.exit(0);
}

const [now, before, month] = await Promise.all([window(9, 3), window(16, 10), window(31, 3)]);
const cur = byQuery(now), prev = byQuery(before), m28 = byQuery(month);
const targets = keywordTargets();
const seen = new Set();
const fmt = (n) => (n == null ? "  -  " : n.toFixed(1).padStart(5));
const page1 = [], close = [], far = [], none = [], wrongPage = [];

for (const { keyword, target } of targets) {
  const k = fold(keyword);
  if (seen.has(k)) continue;
  seen.add(k);
  const c = cur.get(k), p = prev.get(k), mm = m28.get(k);
  const pos = c?.position ?? null;
  const delta = c && p ? p.position - c.position : null; // positive = moved up
  const page = c?.page ?? mm?.page ?? null;
  const line = `${fmt(pos)} ${delta == null ? "      " : (delta >= 0 ? "+" : "") + delta.toFixed(1).padStart(5)}  impr7=${String(c?.impressions ?? 0).padStart(3)} 28d=${fmt(mm?.position ?? null)}  ${keyword}${page ? `  → ${page}` : ""}${target ? `  (target ${target})` : ""}`;
  if (target && page && page !== target) wrongPage.push(`${keyword}: Google shows ${page}, target is ${target}`);
  if (pos == null && mm == null) none.push(`  ${keyword}${target ? `  (target ${target})` : ""}`);
  else if ((pos ?? mm.position) <= 10) page1.push(line);
  else if ((pos ?? mm.position) <= 30) close.push(line);
  else far.push(line);
}

console.log(`Positions, last 7 days of Search Console data (to ${day(3)}). Columns: position, change vs the 7 days before (+ = up), impressions, 28-day position.`);
console.log(`\nPAGE 1 (${page1.length}):`);
page1.forEach((l) => console.log(l));
console.log(`\nCLOSE, positions 11-30: work on these first (${close.length}):`);
close.forEach((l) => console.log(l));
console.log(`\nFAR, beyond 30 (${far.length}):`);
far.forEach((l) => console.log(l));
console.log(`\nNO IMPRESSIONS YET in 28 days (${none.length}): the target page needs these words in its title/H1/text and more internal links:`);
none.forEach((l) => console.log(l));
if (wrongPage.length) {
  console.log(`\nWRONG PAGE (Google prefers another page; strengthen the target and link to it from the page Google picked, or re-target):`);
  wrongPage.forEach((l) => console.log(`  ${l}`));
}

// Searches that are not on our list yet but bring impressions near page 1: candidates for keywords.txt or a new section.
const extra = [...m28.entries()]
  .filter(([q, e]) => !seen.has(q) && e.position <= 30 && e.impressions >= 3)
  .sort((a, b) => b[1].impressions - a[1].impressions)
  .slice(0, 25);
if (extra.length) {
  console.log(`\nOTHER SEARCHES NEAR PAGE 1 (28 days, not in keywords.txt):`);
  for (const [q, e] of extra) console.log(`  ${fmt(e.position)}  impr=${e.impressions}  ${q}  → ${e.page}`);
}

// The same searches typed with and without Vietnamese accents, measured apart (28 days): Google ranks them separately,
// and the unaccented one is often far behind.
const exact = (q) => String(q).toLowerCase().replace(/\s+/g, " ").trim();
const bare = (q) => exact(q).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
const e28 = byQuery(month, exact);
const gaps = [];
const pairsSeen = new Set();
for (const { keyword } of targets) {
  const accented = exact(keyword);
  const plain = bare(keyword);
  if (accented === plain || pairsSeen.has(plain)) continue;
  pairsSeen.add(plain);
  const a = e28.get(accented), b = e28.get(plain);
  if (!a && !b) continue;
  const gap = a && b ? b.position - a.position : null;
  const flag = !b ? "NO DATA without accents" : !a ? "NO DATA with accents" : gap > 5 ? `unaccented ${gap.toFixed(0)} places behind` : gap < -5 ? `accented ${(-gap).toFixed(0)} places behind` : "even";
  gaps.push(`  ${fmt(a?.position ?? null)} / ${fmt(b?.position ?? null)}  impr ${a?.impressions ?? 0}/${b?.impressions ?? 0}  ${accented} | ${plain}  (${flag}${b?.page && a?.page && b.page !== a.page ? `; pages differ: ${a.page} vs ${b.page}` : ""})`);
}
if (gaps.length) {
  console.log(`\nACCENT GAP (28 days; position with accents / without accents, impressions with/without):`);
  gaps.forEach((l) => console.log(l));
}

// Save one snapshot per day.
const today = new Date().toISOString().slice(0, 10);
const old = readCsv();
if (!old.some((r) => r.date === today)) {
  const lines = [...seen].map((k) => {
    const c = cur.get(k);
    return [today, k, c ? c.position.toFixed(1) : "", c?.impressions ?? 0, c?.clicks ?? 0, c?.page ?? ""].join(",");
  });
  fs.mkdirSync(STATE, { recursive: true });
  if (!fs.existsSync(CSV)) fs.writeFileSync(CSV, HEADER + "\n");
  fs.appendFileSync(CSV, lines.join("\n") + "\n");
  console.log(`\nSaved today's snapshot to ${CSV}.`);
}

// Trend from saved snapshots: keywords that moved most over the last 7 snapshots.
const byKey = new Map();
for (const r of readCsv()) if (r.position != null) (byKey.get(r.keyword) ?? byKey.set(r.keyword, []).get(r.keyword)).push(r);
const moves = [...byKey.entries()]
  .map(([k, rs]) => {
    const last = rs.at(-1), first = rs.at(Math.max(0, rs.length - 8));
    return { k, from: first.position, to: last.position, since: first.date };
  })
  .filter((x) => x.since !== today && x.from !== x.to)
  .sort((a, b) => Math.abs(b.from - b.to) - Math.abs(a.from - a.to))
  .slice(0, 10);
if (moves.length) {
  console.log(`\nBIGGEST MOVES in saved snapshots:`);
  for (const x of moves) console.log(`  ${x.k}: ${x.from} → ${x.to} (since ${x.since})`);
}
