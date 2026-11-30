#!/usr/bin/env node
// Posts from the academy's Instagram, fetched daily on the owner's Mac (seo-agent/social) and
// copied to <agent home>/state/social. The agent uses them as material for articles.
//   node social.mjs list               new posts not used yet, newest first (caption, date, files)
//   node social.mjs mark <code> <note> record what was done with a post (e.g. "article /news/x, video 6b...")
//   node social.mjs used               what was done with earlier posts
import fs from "node:fs";
import path from "node:path";
import { STATE } from "./siteconf.mjs";

const DIR = path.join(STATE, "social");
const posts = (() => {
  try {
    return JSON.parse(fs.readFileSync(path.join(DIR, "posts.json"), "utf8")).items ?? [];
  } catch {
    return [];
  }
})();
const usedFile = path.join(DIR, "used.json");
const used = fs.existsSync(usedFile) ? JSON.parse(fs.readFileSync(usedFile, "utf8")) : {};
const [cmd, code, ...note] = process.argv.slice(2);

if (cmd === "mark" && code) {
  used[code] = { at: new Date().toISOString().slice(0, 10), note: note.join(" ") };
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(usedFile, JSON.stringify(used, null, 2));
  console.log(`marked ${code}`);
} else if (cmd === "used") {
  for (const [c, u] of Object.entries(used)) console.log(`${u.at} ${c}: ${u.note}`);
} else {
  const fresh = posts.filter((p) => !used[p.code]);
  if (!posts.length) console.log(`No social posts yet (looked in ${DIR}/posts.json).`);
  else console.log(`${fresh.length} new of ${posts.length} posts.\n`);
  for (const p of fresh) {
    console.log(`## ${p.date} ${p.code} (${p.type}) ${p.url}`);
    if (p.video) console.log(`video: ${path.join(DIR, p.video)}`);
    if (p.image) console.log(`image: ${path.join(DIR, p.image)}`);
    console.log(`${p.caption}\n`);
  }
}
