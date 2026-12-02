#!/usr/bin/env node
// Google Search Console (read-only) with a service-account key: real Google positions for our keywords.
// Usage: node gsc.mjs queries [days=28]      top queries + target keywords with clicks, impressions, position
//        node gsc.mjs pages [days=28]        top pages
//        node gsc.mjs inspect <url>          is this URL indexed? last crawl, canonical
//        node gsc.mjs coverage               index status of every sitemap URL (saved to state/index-status.json)
//        node gsc.mjs sitemaps               submitted sitemaps: last read by Google, URL count
//        node gsc.mjs submit-sitemap         ask Google to read the sitemap again now (needs Full permission for the key)
// Needs GSC_KEY_FILE and GSC_SITE (e.g. sc-domain:example.com) in the agent's env file.
import fs from "node:fs";
import path from "node:path";
import { analytics, call, gscConfigured, GSC_SITE, WRITE } from "./gsc-lib.mjs";

if (!gscConfigured()) {
  console.log("Search Console is not configured (GSC_KEY_FILE / GSC_SITE). Skip ranking data this run.");
  process.exit(0);
}
import { SITE_URL, STATE, keywords } from "./siteconf.mjs";
const TARGETS = keywords().map((k) => k.toLowerCase());

const row = (r) => `${r.keys.join(" | ")}  clicks=${r.clicks} impr=${r.impressions} ctr=${(r.ctr * 100).toFixed(1)}% pos=${r.position.toFixed(1)}`;

const [cmd = "queries", arg] = process.argv.slice(2);
if (cmd === "queries") {
  const days = arg ?? 28;
  const { rows = [] } = await analytics(["query"], days);
  console.log(TARGETS.length ? `Target keywords, last ${days} days (position 1-10 = page 1):` : "No target keywords yet (state/keywords.txt is empty): showing what people already find us for.");
  for (const target of TARGETS) {
    const hit = rows.find((r) => r.keys[0].toLowerCase() === target);
    console.log(hit ? `  ${row(hit)}` : `  ${target}  (no impressions yet)`);
  }
  const words = [...new Set(TARGETS.flatMap((k) => k.split(/\s+/)).filter((w) => w.length > 3))];
  if (words.length) {
    console.log(`\nQueries sharing words with the targets:`);
    rows.filter((r) => words.some((w) => r.keys[0].includes(w)) && !TARGETS.includes(r.keys[0])).slice(0, 60).forEach((r) => console.log(`  ${row(r)}`));
  }
  console.log(`\nTop queries overall:`);
  rows.slice(0, 25).forEach((r) => console.log(`  ${row(r)}`));
} else if (cmd === "pages") {
  const { rows = [] } = await analytics(["page"], arg ?? 28);
  rows.slice(0, 50).forEach((r) => console.log(`  ${row(r)}`));
} else if (cmd === "inspect") {
  const json = await call("https://searchconsole.googleapis.com/v1/urlInspection/index:inspect", {
    inspectionUrl: arg,
    siteUrl: GSC_SITE,
  });
  const r = json.inspectionResult?.indexStatusResult ?? {};
  console.log(JSON.stringify({ verdict: r.verdict, coverage: r.coverageState, lastCrawl: r.lastCrawlTime, googleCanonical: r.googleCanonical, robots: r.robotsTxtState, indexing: r.indexingState }, null, 2));
} else if (cmd === "sitemaps") {
  const { sitemap = [] } = await call(`https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(GSC_SITE)}/sitemaps`, undefined, { method: "GET" });
  for (const s of sitemap) console.log(`${s.path}  submitted ${s.lastSubmitted ?? "-"}  last read by Google ${s.lastDownloaded ?? "never"}  URLs ${s.contents?.map((c) => c.submitted).join("+") ?? "?"}  errors ${s.errors} warnings ${s.warnings}`);
  const live = (await (await fetch(`${SITE_URL}/sitemap.xml`)).text()).match(/<loc>/g)?.length ?? 0;
  console.log(`Live sitemap now has ${live} URLs. If Google's count is lower and it read the sitemap more than a day ago, run: gsc.mjs submit-sitemap`);
} else if (cmd === "submit-sitemap") {
  const feed = encodeURIComponent(arg ?? `${SITE_URL}/sitemap.xml`);
  try {
    await call(`https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(GSC_SITE)}/sitemaps/${feed}`, undefined, { method: "PUT", scope: WRITE });
    console.log(`Submitted ${decodeURIComponent(feed)}: Google will read it again soon.`);
  } catch (error) {
    console.log(`Could not submit (${String(error.message).slice(0, 200)}). The key needs "Full" permission in Search Console (Settings > Users and permissions); until then this is an owner task.`);
  }
} else if (cmd === "coverage") {
  const xml = await (await fetch(`${SITE_URL}/sitemap.xml`)).text();
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const out = {};
  for (let i = 0; i < urls.length; i += 4) {
    await Promise.all(urls.slice(i, i + 4).map(async (url) => {
      try {
        const json = await call("https://searchconsole.googleapis.com/v1/urlInspection/index:inspect", { inspectionUrl: url, siteUrl: GSC_SITE });
        const r = json.inspectionResult?.indexStatusResult ?? {};
        out[url] = { coverage: r.coverageState, lastCrawl: r.lastCrawlTime ?? null, googleCanonical: r.googleCanonical ?? null, robots: r.robotsTxtState, indexing: r.indexingState, fetch: r.pageFetchState };
      } catch (error) {
        out[url] = { coverage: `ERROR ${String(error.message).slice(0, 120)}` };
      }
    }));
  }
  fs.writeFileSync(path.join(STATE, "index-status.json"), JSON.stringify({ checked: new Date().toISOString(), urls: out }, null, 1));
  const groups = {};
  for (const [url, r] of Object.entries(out)) (groups[r.coverage] ??= []).push(url.replace(SITE_URL, "") || "/");
  console.log(`${urls.length} sitemap URLs inspected (saved to state/index-status.json):`);
  for (const [k, list] of Object.entries(groups)) console.log(`  ${list.length}  ${k}`);
  for (const [k, list] of Object.entries(groups)) {
    if (k === "Submitted and indexed") continue;
    console.log(`\n${k}:`);
    list.slice(0, 40).forEach((u) => console.log(`  ${u}`));
    if (list.length > 40) console.log(`  ... ${list.length - 40} more`);
  }
  console.log(`\nWhat to do: "URL is unknown to Google" = not discovered yet (check gsc.mjs sitemaps; add internal links from indexed pages). "Discovered/Crawled - currently not indexed" = Google saw it but judged it not worth indexing yet: make the page more useful and unique, link to it from strong pages. "Duplicate"/"Alternate page" = check the canonical. Errors (404, 5xx, redirect, noindex, blocked) = fix the page.`);
} else {
  console.error("usage: gsc.mjs queries|pages [days] | inspect <url> | coverage | sitemaps | submit-sitemap");
  process.exit(2);
}
