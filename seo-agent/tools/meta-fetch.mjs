#!/usr/bin/env node
// New posts from the site's own Facebook Page and its linked Instagram account, read through Meta's
// official Graph API with a Page access token (set up once with meta-token.mjs). No login, no browser,
// no AI: it saves each post's text, time, link and photos to <agent home>/state/social/, the same
// posts.json that social.mjs lists for the agent.
//
//   node meta-fetch.mjs            fetch posts newer than the last fetch (first time: META_SINCE_DAYS back)
//   node meta-fetch.mjs --check    only test the token: which Page and Instagram account it reads
//
// Environment (from <agent home>/env, exported by run.sh): META_PAGE_TOKEN, META_PAGE_ID,
// META_IG_ID (optional), META_SINCE_DAYS (first fetch, default 60), META_GRAPH_VERSION (default v23.0),
// SOCIAL_VIDEOS=yes to keep reel videos too (only for sites whose CMS has a Videos library).
import fs from "node:fs";
import path from "node:path";
import { STATE } from "./siteconf.mjs";

const TOKEN = process.env.META_PAGE_TOKEN;
const PAGE = process.env.META_PAGE_ID;
const IG = process.env.META_IG_ID;
const VERSION = process.env.META_GRAPH_VERSION || "v23.0";
const SINCE_DAYS = Number(process.env.META_SINCE_DAYS || 60);
const VIDEOS = process.env.SOCIAL_VIDEOS === "yes";
const DIR = path.join(STATE, "social");
const MANIFEST = path.join(DIR, "posts.json");
const ERROR_FILE = path.join(DIR, "fetch-error.txt");
const log = (msg) => console.log(`meta-fetch: ${msg}`);

if (!TOKEN || !PAGE) {
  log("not set up (META_PAGE_TOKEN / META_PAGE_ID missing in the env file): skipped");
  process.exit(0);
}
fs.mkdirSync(DIR, { recursive: true });

/** GET from the Graph API; the token goes in a header so it never shows in a URL or a log */
async function graph(pathOrUrl, params = {}) {
  const url = pathOrUrl.startsWith("https://")
    ? new URL(pathOrUrl)
    : new URL(`https://graph.facebook.com/${VERSION}/${pathOrUrl.replace(/^\//, "")}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  url.searchParams.delete("access_token"); // paging links carry it: send it once, in the header
  const res = await fetch(url, { headers: { Authorization: `Bearer ${TOKEN}` } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.error) {
    const e = body.error ?? {};
    throw new Error(`Graph API ${res.status}: ${e.message ?? "no message"} (code ${e.code ?? "?"}${e.error_subcode ? `/${e.error_subcode}` : ""})`);
  }
  return body;
}

/** Every page of a list, newest first, until an item is older than `since` */
async function list(pathname, params, since, timeOf) {
  const out = [];
  let page = await graph(pathname, params);
  for (let n = 0; n < 40; n++) {
    for (const item of page.data ?? []) {
      if (new Date(timeOf(item)) < since) return out;
      out.push(item);
    }
    if (!page.paging?.next) break;
    page = await graph(page.paging.next);
  }
  return out;
}

/** "2026-12-08T11:30:00+0000" → "2026-12-08T18:30:00+07:00" (Vietnam time, as the website shows it) */
function vnTime(iso) {
  const d = new Date(new Date(iso).getTime() + 7 * 3600_000);
  return d.toISOString().slice(0, 19) + "+07:00";
}

async function download(url, name) {
  const file = path.join(DIR, name);
  if (fs.existsSync(file)) return name;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`download ${res.status} for ${name}`);
  fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  return name;
}
const extOf = (url, fallback) => (new URL(url).pathname.match(/\.(jpe?g|png|webp|mp4|mov)$/i)?.[1] ?? fallback).toLowerCase();

/** Text compared across Facebook and Instagram to spot the same post shared to both */
const sameText = (s) => String(s ?? "").normalize("NFC").replace(/#\S+/g, "").replace(/\W+/gu, " ").trim().toLowerCase().slice(0, 80);

async function check() {
  const page = await graph(PAGE, { fields: "name,link,instagram_business_account{username}" });
  log(`Page: ${page.name} (${page.link ?? PAGE})`);
  if (IG) {
    const ig = await graph(IG, { fields: "username,media_count" });
    log(`Instagram: @${ig.username}, ${ig.media_count} posts`);
  } else log(page.instagram_business_account ? `Instagram linked (@${page.instagram_business_account.username}) but META_IG_ID is not set` : "no Instagram account linked to this Page");
}

async function main() {
  if (process.argv.includes("--check")) return check();

  const manifest = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, "utf8")) : { items: [] };
  const known = new Set(manifest.items.map((i) => i.code));
  const since = manifest.metaFetchedAt
    ? new Date(new Date(manifest.metaFetchedAt).getTime() - 3 * 86_400_000) // overlap: late edits, clock skew
    : new Date(Date.now() - SINCE_DAYS * 86_400_000);
  const started = new Date().toISOString();
  const fresh = [];

  // Instagram first: its photos are the originals, so a post shared to both keeps the Instagram copy.
  if (IG) {
    const media = await list(
      `${IG}/media`,
      { fields: "id,caption,media_type,media_product_type,media_url,thumbnail_url,permalink,shortcode,timestamp,children{media_type,media_url,thumbnail_url}", limit: 50 },
      since,
      (m) => m.timestamp,
    );
    for (const m of media) {
      const code = m.shortcode || m.permalink?.match(/\/(?:p|reel|tv)\/([^/]+)/)?.[1] || `ig_${m.id}`;
      if (known.has(code)) continue;
      const day = vnTime(m.timestamp).slice(0, 10);
      const parts = m.media_type === "CAROUSEL_ALBUM" ? (m.children?.data ?? []) : [m];
      const images = [];
      const videos = [];
      for (const [i, p] of parts.entries()) {
        const suffix = parts.length > 1 ? `-${i + 1}` : "";
        if (p.media_type === "VIDEO") {
          if (p.thumbnail_url) images.push(await download(p.thumbnail_url, `${day}-${code}${suffix}.jpg`));
          if (VIDEOS && p.media_url) videos.push(await download(p.media_url, `${day}-${code}${suffix}.mp4`));
        } else if (p.media_url) {
          images.push(await download(p.media_url, `${day}-${code}${suffix}.${extOf(p.media_url, "jpg")}`));
        }
      }
      fresh.push({
        code,
        source: "instagram",
        type: m.media_type === "CAROUSEL_ALBUM" ? "carousel" : m.media_type === "VIDEO" ? "video" : "photo",
        url: m.permalink,
        date: day,
        takenAt: vnTime(m.timestamp),
        caption: m.caption ?? "",
        images,
        image: images[0] ?? null,
        videos,
        video: videos[0] ?? null,
      });
    }
  }

  const posts = await list(
    `${PAGE}/posts`,
    { fields: "id,message,created_time,permalink_url,full_picture,attachments{media_type,type,media,subattachments{media_type,type,media}}", limit: 50 },
    since,
    (p) => p.created_time,
  );
  for (const p of posts) {
    const code = `fb_${p.id}`;
    if (known.has(code)) continue;
    // A post shared to both: keep the Instagram one, note the Facebook link on it
    const text = sameText(p.message);
    const twin = text && [...fresh, ...manifest.items].find(
      // Items fetched on the owner's Mac (Skill & Mix, before 2026-12-08) have no source: they are Instagram posts
      (i) => (i.source ?? "instagram") === "instagram" && sameText(i.caption) === text && Math.abs(new Date(i.takenAt) - new Date(p.created_time)) < 2 * 86_400_000,
    );
    if (twin) {
      twin.alsoOn = [...new Set([...(twin.alsoOn ?? []), p.permalink_url])];
      // Facebook is the main source for House of Senses (owner 2026-12-13): its posting time wins
      twin.facebookAt ??= vnTime(p.created_time);
      continue;
    }
    if (!p.message && !p.full_picture) continue; // cover-photo changes and the like
    const day = vnTime(p.created_time).slice(0, 10);
    const attachment = p.attachments?.data?.[0];
    const parts = attachment?.subattachments?.data?.length ? attachment.subattachments.data : attachment ? [attachment] : [];
    const short = p.id.split("_").pop();
    const images = [];
    for (const [i, a] of parts.entries()) {
      const src = a.media?.image?.src;
      if (src) images.push(await download(src, `${day}-fb${short}${parts.length > 1 ? `-${i + 1}` : ""}.${extOf(src, "jpg")}`));
    }
    if (!images.length && p.full_picture) images.push(await download(p.full_picture, `${day}-fb${short}.${extOf(p.full_picture, "jpg")}`));
    const isVideo = parts.some((a) => /video/i.test(a.media_type ?? a.type ?? ""));
    fresh.push({
      code,
      source: "facebook",
      type: isVideo ? "video" : images.length > 1 ? "carousel" : images.length ? "photo" : "text",
      url: p.permalink_url,
      date: day,
      takenAt: vnTime(p.created_time),
      caption: p.message ?? "",
      images,
      image: images[0] ?? null,
      videos: [],
      video: null,
    });
  }

  manifest.items = [...fresh, ...manifest.items].sort((a, b) => new Date(b.takenAt ?? b.date) - new Date(a.takenAt ?? a.date));
  manifest.metaFetchedAt = started;
  fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2));
  fs.rmSync(ERROR_FILE, { force: true });
  log(`${fresh.length} new post(s) since ${since.toISOString().slice(0, 10)}`);
}

main().catch((e) => {
  // The agent sees this through social.mjs list and tells the owner (an expired token needs meta-token.mjs again)
  fs.writeFileSync(ERROR_FILE, `${new Date().toISOString()} ${e.message}\n`);
  log(`failed: ${e.message}`);
  process.exit(1);
});
