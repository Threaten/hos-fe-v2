#!/usr/bin/env node
// Which of The Butter Club's bakes are on today, from the shop's own Threads post of the day,
// read through the official Threads API with the account's token (set up once with threads-token.mjs).
// Read-only on Threads. The shop's bakes live in the CMS (Branches > Shop downstairs > Our bakes);
// this ticks "On today" on the ones today's posts name and, while "Prices from Threads" is ticked
// there (the default, owner 2026-12-19), copies a price a post gives for a bake already in the list.
// It never adds a bake or changes a name.
//
//   node threads-fetch.mjs           tick today's bakes when today's posts are new or changed
//   node threads-fetch.mjs --bakes   read today's posts again even when nothing changed
//   node threads-fetch.mjs --check   only test the token: which account it reads
//
// Environment (from <agent home>/env, exported by run.sh): THREADS_TOKEN, THREADS_TOKEN_SAVED_AT,
// CLAUDE_CODE_OAUTH_TOKEN (the Pro subscription, to read the posts; BAKES_MODEL, default haiku).
// The branch is the one whose "Shop downstairs" Threads link names this account.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { HOME, KIT, STATE } from "./siteconf.mjs";

let TOKEN = process.env.THREADS_TOKEN;
const DIR = path.join(STATE, "threads");
const ERROR_FILE = path.join(DIR, "fetch-error.txt");
const ENV_FILE = path.join(HOME, "env");
const log = (msg) => console.log(`threads-fetch: ${msg}`);
const CHECK = process.argv.includes("--check");
/** --bakes: read today's bakes again even when no post changed */
const FORCE_BAKES = process.argv.includes("--bakes");

if (!TOKEN) {
  log("not set up (THREADS_TOKEN missing in the env file): skipped");
  process.exit(0);
}
fs.mkdirSync(DIR, { recursive: true });

/** GET from the Threads API; the token goes in a header so it never shows in a URL or a log */
async function threads(pathname, params = {}) {
  const url = new URL(`https://graph.threads.net/v1.0/${pathname.replace(/^\//, "")}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  const res = await fetch(url, { headers: { Authorization: `Bearer ${TOKEN}` } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.error) {
    const e = body.error ?? {};
    throw new Error(`Threads API ${res.status}: ${e.message ?? "no message"} (code ${e.code ?? "?"})`);
  }
  return body;
}

/** The CMS, through the agent's payload.sh / upload.sh (its API key never reaches this script) */
function cms(method, apiPath, body) {
  let file;
  if (body) {
    file = path.join(DIR, `body-${process.pid}.json`);
    fs.writeFileSync(file, JSON.stringify(body));
  }
  const r = spawnSync(path.join(KIT, "tools", "payload.sh"), [method, apiPath, ...(file ? [file] : [])], { encoding: "utf8" });
  if (file) fs.rmSync(file, { force: true });
  if (r.status !== 0) throw new Error(`CMS ${method} ${apiPath.split("?")[0]} failed: ${(r.stderr || r.stdout).slice(0, 300)}`);
  return JSON.parse(r.stdout);
}
/** A KEY=value line of the env file (when this script runs outside run.sh, e.g. from threads-token.mjs) */
function envValue(key) {
  try {
    const m = fs.readFileSync(ENV_FILE, "utf8").match(new RegExp(`^${key}=(.*)$`, "m"));
    return m ? m[1].trim().replace(/^(["'])(.*)\1$/, "$2") : undefined;
  } catch {
    return undefined;
  }
}

/** Set KEY=value lines in the env file, keeping every other line */
function saveEnv(values) {
  let text = fs.readFileSync(ENV_FILE, "utf8");
  for (const [key, value] of Object.entries(values)) {
    const line = `${key}=${value}`;
    const re = new RegExp(`^${key}=.*$`, "m");
    text = re.test(text) ? text.replace(re, line) : `${text.replace(/\n?$/, "\n")}${line}\n`;
  }
  fs.writeFileSync(ENV_FILE, text, { mode: 0o600 });
  fs.chmodSync(ENV_FILE, 0o600);
}

/** Long-lived tokens last 60 days; refreshing one gives 60 more. Done weekly so it never lapses. */
async function refreshToken() {
  const saved = Date.parse(process.env.THREADS_TOKEN_SAVED_AT || "");
  if (saved && Date.now() - saved < 7 * 86_400_000) return;
  const body = await threads("refresh_access_token", { grant_type: "th_refresh_token" }).catch(async () => {
    // Some API versions only take the token as a parameter here
    const url = new URL("https://graph.threads.net/refresh_access_token");
    url.searchParams.set("grant_type", "th_refresh_token");
    url.searchParams.set("access_token", TOKEN);
    const res = await fetch(url);
    return res.json();
  });
  if (!body?.access_token) throw new Error(`token refresh failed: ${body?.error?.message ?? "no token returned"}`);
  TOKEN = body.access_token;
  saveEnv({ THREADS_TOKEN: TOKEN, THREADS_TOKEN_SAVED_AT: new Date().toISOString() });
  log(`token refreshed, valid ${Math.round((body.expires_in ?? 0) / 86400)} more days`);
}

/** The day in Saigon (YYYY-MM-DD) of a time */
function saigonDay(t) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(t));
}

/** The post's text with the shop's own replies under it (a Threads "thread"), in order */
async function fullText(post, username) {
  const parts = [post.text ?? ""];
  try {
    const { data = [] } = await threads(`${post.id}/conversation`, { fields: "id,text,username,timestamp", reverse: false });
    for (const r of data.filter((r) => r.username === username && r.text).sort((a, b) => a.timestamp.localeCompare(b.timestamp))) {
      parts.push(r.text);
    }
  } catch (e) {
    log(`replies of ${post.id} not read: ${e.message}`);
  }
  return parts.map((t) => t.trim()).filter(Boolean).join("\n\n");
}

/**
 * Claude (the Pro subscription the agent already uses, a small model, no tools) reads today's posts
 * against the shop's list of bakes and says which are on today. The baker writes freely ("hôm nay
 * bếp chỉ có pâté chaud", "hết tart rồi"), so a rule-based match would miss too much. Nothing is
 * ticked when the posts do not say what is baked (a closing notice, a thank-you).
 */
function readTodaysBakes(texts, bakes) {
  const prompt = [
    "Below are today's posts from a small bakery in Saigon, oldest first, written by the shop in Vietnamese, and the bakery's list of bakes.",
    "Say which bakes of the list the posts say are available today, as they stand after the last post: leave out anything a later post says is sold out.",
    "Match loosely (\"tart\" is \"Tart trứng\", \"su kem\" can be either cream puff size if the post does not say), but only to items of the list.",
    "Answer with JSON only, no other text, in this shape:",
    '{"menu": true, "today": [1, 4], "prices": {"1": 25000}, "notInList": ["Bánh bông lan"]}',
    "today: the numbers of the list's items on today. notInList: bakes the posts name that are not in the list.",
    "prices: for a list item whose price per piece the posts state outright, its number and that price in đồng as a whole number (\"25k\" and \"25.000\" are 25000). Leave an item out when no price is written for it, when the price is for a box or a combo, or when it is unclear which item a price belongs to.",
    'If the posts do not say what is baked today (a closing notice, a thank-you, news only), answer {"menu": false, "today": [], "prices": {}, "notInList": []}. Never guess.',
    "",
    "The list:",
    ...bakes.map((b, i) => `${i + 1}. ${b.nameVi}${b.name ? ` (${b.name})` : ""}${b.price ? `, now ${b.price}` : ""}`),
    "",
    ...texts.map((t, i) => `Post ${i + 1}, ${t.time}:\n${t.text}\n`),
  ].join("\n");
  const env = { ...process.env };
  delete env.ANTHROPIC_API_KEY; // Pro subscription only, never API credit
  env.CLAUDE_CODE_OAUTH_TOKEN ||= envValue("CLAUDE_CODE_OAUTH_TOKEN");
  // claude lives in ~/.local/bin, which a bare PATH (cron, a plain ssh command) does not include
  const home = process.env.HOME || "";
  env.PATH = [path.join(home, ".local/bin"), path.join(home, ".npm-global/bin"), "/usr/local/bin", env.PATH].filter(Boolean).join(":");
  const r = spawnSync("claude", ["-p", prompt, "--model", process.env.BAKES_MODEL || "haiku", "--max-turns", "1", "--output-format", "text"], {
    cwd: DIR,
    env,
    encoding: "utf8",
    timeout: 180_000,
  });
  const out = (r.stdout || "").trim();
  fs.writeFileSync(path.join(DIR, `bakes-${saigonDay(new Date())}.txt`), `${prompt}\n\n=== answer ===\n${out}\n${r.stderr || ""}`);
  try {
    return JSON.parse(out.slice(out.indexOf("{"), out.lastIndexOf("}") + 1));
  } catch {
    throw new Error(`today's bakes: no answer to read (${r.status ?? r.error?.message ?? "?"})`);
  }
}

const STATE_FILE = path.join(DIR, "today.json");

try {
  const me = await threads("me", { fields: "id,username" });
  if (CHECK) {
    log(`token works: reads @${me.username}`);
    process.exit(0);
  }
  await refreshToken();

  // The branch whose shop links to this account
  const { docs: branches } = cms("GET", "/api/tenants?depth=0&limit=20&select[shop]=true&select[name]=true");
  const branch = branches.find((b) => (b.shop?.threads ?? "").toLowerCase().includes(`@${me.username.toLowerCase()}`));
  if (!branch) throw new Error(`no branch has https://www.threads.com/@${me.username} as its shop's Threads link (CMS: Branches > Shop downstairs)`);

  const day = saigonDay(new Date());
  const { data: posts = [] } = await threads("me/threads", { fields: "id,media_type,text,timestamp", limit: 15 });
  const todays = posts
    .filter((p) => p.media_type !== "REPOST_FACADE" && saigonDay(p.timestamp) === day)
    .sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  fs.rmSync(ERROR_FILE, { force: true });
  if (!todays.length) {
    log(`@${me.username}: no post today yet`);
    process.exit(0);
  }
  const texts = [];
  for (const post of todays) {
    const text = await fullText(post, me.username);
    if (text) texts.push({ text, time: new Date(post.timestamp).toLocaleTimeString("en-GB", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit" }) });
  }
  // Read again only when today's posts (or the replies under them) changed since the last read
  const seen = JSON.stringify(texts);
  const state = (() => { try { return JSON.parse(fs.readFileSync(STATE_FILE, "utf8")); } catch { return {}; } })();
  if (!FORCE_BAKES && state.day === day && state.seen === seen) process.exit(0);

  const tenant = cms("GET", `/api/tenants/${branch.id}?depth=0`);
  const bakes = tenant.shop?.bakes ?? [];
  if (!bakes.length) throw new Error("the shop has no bakes in the CMS to tick");
  const answer = readTodaysBakes(texts, bakes);
  fs.writeFileSync(STATE_FILE, JSON.stringify({ day, seen }));
  const notInList = (answer.notInList ?? []).map(String).filter(Boolean);
  if (notInList.length) {
    // A bake the list does not have yet: noted for the owner, never added (its price is the shop's to set)
    fs.appendFileSync(path.join(DIR, "not-in-list.txt"), `${day} ${notInList.join(", ")}\n`);
    log(`today's posts name bakes not in the list (noted, not added): ${notInList.join(", ")}`);
  }
  // Prices the posts give, written the way the shop types them ("25.000 ₫"); off when the owner unticks "Prices from Threads"
  const prices = new Map();
  if (tenant.shop?.pricesFromThreads !== false) {
    for (const [k, v] of Object.entries(answer.prices ?? {})) {
      const i = Number(k);
      const amount = Math.round(Number(v));
      // a bake costs between 1.000 and 2.000.000 đồng; anything else is a misreading
      if (!(i >= 1 && i <= bakes.length) || !(amount >= 1_000 && amount <= 2_000_000)) continue;
      // a bake sold in sizes ("50.000 ₫ (S) · 80.000 ₫ (L)") keeps its typed prices: one number from a post would erase a size
      if (/·|\(S\)|\(L\)|\(M\)/i.test(bakes[i - 1].price ?? "")) continue;
      const price = `${amount.toLocaleString("de-DE")} ₫`;
      if (price !== bakes[i - 1].price) prices.set(i, price);
    }
  }
  const on = new Set((answer.today ?? []).map(Number).filter((n) => n >= 1 && n <= bakes.length));
  const tick = Boolean(answer.menu) && on.size > 0;
  if (!tick && !prices.size) {
    log("today's posts name none of the bakes; the ticks were left as they are");
    process.exit(0);
  }
  // The whole group goes back as it was, with only the ticks and prices changed (the CMS dates the ticks itself)
  const shop = {
    ...tenant.shop,
    bakes: bakes.map((b, i) => ({ ...b, ...(tick ? { today: on.has(i + 1) } : {}), ...(prices.has(i + 1) ? { price: prices.get(i + 1) } : {}) })),
  };
  cms("PATCH", `/api/tenants/${branch.id}`, { shop });
  log(tick ? `on today: ${bakes.filter((_, i) => on.has(i + 1)).map((b) => b.nameVi).join(", ")}` : "today's posts name none of the bakes; the ticks were left as they are");
  for (const [i, price] of prices) {
    const b = bakes[i - 1];
    log(`price of ${b.nameVi}: ${b.price || "none"} -> ${price}`);
    fs.appendFileSync(path.join(DIR, "price-changes.txt"), `${day} ${b.nameVi}: ${b.price || "none"} -> ${price}\n`);
  }
} catch (e) {
  fs.writeFileSync(ERROR_FILE, `${new Date().toISOString()} ${e.message}\n`);
  log(`FAILED: ${e.message}`);
  process.exitCode = 1;
}
