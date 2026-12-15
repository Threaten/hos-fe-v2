#!/usr/bin/env node
// The newest posts of the branch's shop downstairs (The Butter Club) from its own Threads account,
// read through the official Threads API with the account's token (set up once with threads-token.mjs).
// Read-only on Threads, no AI: each new post (with the shop's own replies under it, and its photos)
// becomes a "Shop post" in the CMS, which the shop page shows as "Fresh from the oven".
//
//   node threads-fetch.mjs           copy new posts; refresh the token when it is a week old
//   node threads-fetch.mjs --check   only test the token: which account it reads
//
// Environment (from <agent home>/env, exported by run.sh): THREADS_TOKEN, THREADS_TOKEN_SAVED_AT,
// CLAUDE_CODE_OAUTH_TOKEN (the Pro subscription, to read today's bakes from the posts; BAKES_MODEL, default haiku).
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
/** Posts younger than this are read again: the shop often adds a reply under its post a bit later */
const RECHECK_HOURS = 24;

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
function upload(file, alt) {
  const r = spawnSync(path.join(KIT, "tools", "upload.sh"), ["media", file, alt], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`upload failed: ${(r.stderr || r.stdout).slice(0, 300)}`);
  return JSON.parse(r.stdout).doc.id;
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

/**
 * "Today's bakes" from today's posts: the baker writes freely ("hôm nay bếp chỉ có pâté chaud"),
 * so Claude (the Pro subscription the agent already uses, a small model, no tools) reads today's
 * posts and returns what is on offer today. It writes nothing when the posts do not say what is
 * baked (a closing notice, a thank-you), so a list typed in the CMS is never replaced by guesswork.
 */
function updateTodaysBakes(branch) {
  const day = saigonDay(new Date());
  const start = new Date(`${day}T00:00:00+07:00`).toISOString();
  const { docs } = cms("GET", `/api/shop-posts?where[branch][equals]=${branch.id}&where[postedAt][greater_than_equal]=${start}&sort=postedAt&limit=20&depth=0`);
  const posts = docs.filter((d) => d.text?.trim() && !d.hidden);
  if (!posts.length) return;
  const prompt = [
    "Below are today's posts from a small bakery in Saigon, oldest first, written by the shop in Vietnamese.",
    "List the bakes (and drinks, jams or sauces) the posts say are available today, as they stand after the last post: drop anything a later post says is sold out.",
    "Answer with JSON only, no other text, in this shape:",
    '{"menu": true, "items": [{"nameVi": "Pâté chaud", "name": "Pâté chaud", "price": "35.000 ₫"}]}',
    "nameVi: the name as the shop writes it, with correct Vietnamese diacritics and capitalised like a menu item. name: the usual English name (keep French or other names as they are; same as nameVi when there is no better English). price: only if the posts give one, written like 35.000 ₫; otherwise an empty string.",
    'If the posts do not say what is baked today (a closing notice, a thank-you, news only), answer {"menu": false, "items": []}. Never invent an item.',
    "",
    ...posts.map((d, i) => `Post ${i + 1}, ${new Date(d.postedAt).toLocaleTimeString("en-GB", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit" })}:\n${d.text.trim()}\n`),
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
  fs.writeFileSync(path.join(DIR, `bakes-${day}.txt`), `${prompt}\n\n=== answer ===\n${out}\n${r.stderr || ""}`);
  let parsed;
  try {
    parsed = JSON.parse(out.slice(out.indexOf("{"), out.lastIndexOf("}") + 1));
  } catch {
    log(`today's bakes: no answer to read (${r.status ?? r.error?.message ?? "?"}); the list was left as it is`);
    return;
  }
  const items = (parsed.items ?? [])
    .map((it) => ({ nameVi: String(it.nameVi ?? "").trim(), name: String(it.name ?? "").trim(), price: String(it.price ?? "").trim() }))
    .filter((it) => it.nameVi)
    .map((it) => ({ ...it, name: it.name && it.name !== it.nameVi ? it.name : "" }))
    .slice(0, 30);
  if (!parsed.menu || !items.length) {
    log("today's bakes: today's posts name no bakes; the list was left as it is");
    return;
  }
  // The whole group goes back as it was, with only today's list replaced
  const tenant = cms("GET", `/api/tenants/${branch.id}?depth=0`);
  const shop = { ...(tenant.shop ?? {}), today: { date: posts[posts.length - 1].postedAt, items } };
  cms("PATCH", `/api/tenants/${branch.id}`, { shop });
  log(`today's bakes: ${items.map((it) => it.nameVi).join(", ")}`);
}

const extOf = (url) => (new URL(url).pathname.match(/\.(jpe?g|png|webp)$/i)?.[1] ?? "jpg").toLowerCase();
async function download(url, name) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`photo download ${res.status}`);
  const file = path.join(DIR, `${name}.${extOf(url)}`);
  fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  return file;
}

/** The post's photos: a carousel's pictures, a photo, or a video's cover */
function photosOf(post) {
  const parts = post.media_type === "CAROUSEL_ALBUM" ? post.children?.data ?? [] : [post];
  return parts
    .map((p) => (p.media_type === "IMAGE" ? p.media_url : p.media_type === "VIDEO" ? p.thumbnail_url : null))
    .filter(Boolean);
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

  const { data: posts = [] } = await threads("me/threads", {
    fields: "id,media_type,media_url,thumbnail_url,permalink,text,timestamp,is_quote_post,children{media_type,media_url,thumbnail_url}",
    limit: 15,
  });
  let added = 0;
  let updated = 0;
  let todayChanged = false;
  const isToday = (iso) => saigonDay(iso) === saigonDay(new Date());
  for (const post of posts) {
    if (post.media_type === "REPOST_FACADE") continue; // someone else's post, shared
    const { docs } = cms("GET", `/api/shop-posts?where[threadsId][equals]=${post.id}&depth=0&limit=1`);
    const existing = docs[0];
    const young = Date.now() - Date.parse(post.timestamp) < RECHECK_HOURS * 3_600_000;
    if (existing && !young) continue;
    const text = await fullText(post, me.username);
    if (existing) {
      if (existing.text !== text) {
        cms("PATCH", `/api/shop-posts/${existing.id}`, { text });
        updated++;
        if (isToday(post.timestamp)) todayChanged = true;
      }
      continue;
    }
    const day = post.timestamp.slice(0, 10);
    const images = [];
    for (const [i, url] of photosOf(post).entries()) {
      const file = await download(url, `${day}-${post.id}-${i + 1}`);
      images.push(upload(file, `${branch.shop?.name || "Shop"}: photo from the post of ${day}`));
    }
    cms("POST", "/api/shop-posts", {
      branch: branch.id,
      threadsId: post.id,
      permalink: post.permalink,
      postedAt: new Date(post.timestamp).toISOString(),
      text,
      images,
    });
    added++;
    if (isToday(post.timestamp)) todayChanged = true;
  }
  fs.rmSync(ERROR_FILE, { force: true });
  log(`@${me.username} → ${branch.name}: ${added} new, ${updated} updated`);
  // Also when today's posts are in but the list is not yet today's (an earlier read failed)
  const todaysPost = posts.some((p) => p.media_type !== "REPOST_FACADE" && isToday(p.timestamp));
  const listIsToday = branch.shop?.today?.date && isToday(branch.shop.today.date);
  if (todayChanged || FORCE_BAKES || (todaysPost && !listIsToday)) updateTodaysBakes(branch);
} catch (e) {
  fs.writeFileSync(ERROR_FILE, `${new Date().toISOString()} ${e.message}\n`);
  log(`FAILED: ${e.message}`);
  process.exitCode = 1;
}
