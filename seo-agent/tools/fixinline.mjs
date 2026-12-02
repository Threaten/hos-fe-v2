#!/usr/bin/env node
// Finds Markdown that ended up as plain text in the CMS rich text ("**[Bar Skill](/courses/bar-skill)**" shown
// literally on the page) and turns it into real bold/italic/link nodes, keeping the text's own formatting.
// Usage: node fixinline.mjs check                 list every affected document (news, courses, staff, services)
//        node fixinline.mjs fix <collection> <id> <out.json>   write a PATCH body for one document,
//                                                  then: payload.sh PATCH /api/<collection>/<id> <out.json>
import fs from "node:fs";
import { inline } from "./lexical-inline.mjs";
import { conf } from "./siteconf.mjs";

// Collections with rich text to check: RICH_COLLECTIONS in site.conf (space-separated).
const COLLECTIONS = (conf.RICH_COLLECTIONS || "news courses staff services").split(/\s+/).filter(Boolean);
const MARKDOWN = /\[[^\]]+\]\([^)\s]+\)|\*\*[^*]+\*\*/;
const API = (process.env.PAYLOAD_URL || conf.DEFAULT_PAYLOAD_URL).replace(/\/$/, "");

/** Returns a copy of a rich-text value with Markdown text nodes re-parsed, and how many nodes changed. */
function repair(node) {
  let changed = 0;
  const visit = (n) => {
    if (!n || typeof n !== "object" || !Array.isArray(n.children)) return n;
    const kids = [];
    for (const c of n.children) {
      if (c?.type === "text" && MARKDOWN.test(c.text) && n.type !== "link") {
        const parsed = inline(c.text, c.format ?? 0);
        kids.push(...parsed);
        changed++;
      } else kids.push(visit(c));
    }
    return { ...n, children: kids };
  };
  return { value: node?.root ? { ...node, root: visit(node.root) } : node, changed };
}

/** Rich-text fields of a document: any value shaped like { root: { children } }, at any depth. */
function richFields(doc, path = []) {
  const out = [];
  if (Array.isArray(doc)) doc.forEach((v, i) => out.push(...richFields(v, [...path, i])));
  else if (doc && typeof doc === "object") {
    if (doc.root && Array.isArray(doc.root.children)) out.push(path);
    else for (const [k, v] of Object.entries(doc)) out.push(...richFields(v, [...path, k]));
  }
  return out;
}
const get = (o, p) => p.reduce((a, k) => a?.[k], o);

async function fetchDocs(collection) {
  const r = await fetch(`${API}/api/${collection}?limit=500&depth=0&draft=false`);
  return (await r.json()).docs ?? [];
}

const [cmd, collection, id, out] = process.argv.slice(2);
if (cmd === "check") {
  let total = 0;
  for (const c of COLLECTIONS) {
    for (const doc of await fetchDocs(c)) {
      const n = richFields(doc).reduce((sum, p) => sum + repair(get(doc, p)).changed, 0);
      if (n) {
        total++;
        console.log(`${c} ${doc.id} ${doc.slug ?? ""}: ${n} text node(s) with raw Markdown`);
      }
    }
  }
  console.log(total ? `${total} document(s) to fix: node fixinline.mjs fix <collection> <id> <out.json>` : "No raw Markdown found.");
} else if (cmd === "fix" && collection && id && out) {
  const doc = await (await fetch(`${API}/api/${collection}/${id}?depth=0`)).json();
  const body = {};
  let changed = 0;
  for (const p of richFields(doc)) {
    // Only top-level fields are patched as a whole; nested rich text (inside arrays/blocks) patches its top-level field.
    const top = p[0];
    const r = repair(get(doc, p));
    if (!r.changed) continue;
    changed += r.changed;
    body[top] ??= structuredClone(doc[top]);
    if (p.length === 1) body[top] = r.value;
    else get(body, p.slice(0, -1))[p.at(-1)] = r.value;
  }
  if (!changed) {
    console.log("Nothing to fix.");
    process.exit(0);
  }
  fs.writeFileSync(out, JSON.stringify(body));
  console.log(`${changed} text node(s) fixed in ${Object.keys(body).join(", ")}; wrote ${out}`);
} else {
  console.error("usage: node fixinline.mjs check | fix <collection> <id> <out.json>");
  process.exit(2);
}
