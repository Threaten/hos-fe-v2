#!/usr/bin/env node
// Posts from the site's own Instagram / Facebook Page, saved in <agent home>/state/social/posts.json:
// fetched on the owner's Mac (seo-agent/social, Skill & Mix) or through the Graph API by meta-fetch.mjs.
// The agent uses them as material for articles.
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
  const failed = path.join(DIR, "fetch-error.txt");
  if (fs.existsSync(failed)) {
    console.log(`FETCH FAILED (tell the owner in owner-todo.md; an expired or invalid token needs \`node <tools>/meta-token.mjs\` run again on the server): ${fs.readFileSync(failed, "utf8").trim()}\n`);
  }
  if (!posts.length) console.log(`No social posts yet (looked in ${DIR}/posts.json).`);
  else console.log(`${fresh.length} new of ${posts.length} posts.\n`);
  for (const p of fresh) {
    console.log(`## ${p.date} ${p.code} (${p.type}) ${p.url}`);
    // Facebook is the main source for House of Senses (owner 2026-12-13)
    if (p.facebookAt) {
      console.log(`posted on Facebook: ${p.facebookAt} (main source: use as the article's publishedAt)`);
      console.log(`also on Instagram: ${p.takenAt ?? p.date} (its photos are usually sharper)`);
    } else {
      const where = p.source === "facebook" ? "Facebook" : "Instagram";
      console.log(`posted on ${where}: ${p.takenAt ?? p.date} (use as the article's publishedAt)`);
    }
    for (const u of p.alsoOn ?? []) console.log(`same post on Facebook: ${u}`);
    if (p.video) console.log(`video: ${path.join(DIR, p.video)}`);
    const photos = p.images?.length ? p.images : p.image ? [p.image] : [];
    for (const v of p.videos ?? []) if (v !== p.video) console.log(`video: ${path.join(DIR, v)}`);
    if (p.type === "video" && p.image) console.log(`cover: ${path.join(DIR, p.image)}`);
    else for (const f of photos) console.log(`photo: ${path.join(DIR, f)}`);
    console.log(`${p.caption}\n`);
  }
}
