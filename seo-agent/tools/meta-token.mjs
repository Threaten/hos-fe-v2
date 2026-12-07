#!/usr/bin/env node
// One-time setup, run by the owner in a terminal on the server: turns a short-lived token from
// Meta's Graph API Explorer into Page access tokens that do not expire, and saves them in the
// agents' env files (owner-only, chmod 600). Secrets are typed here, hidden, and never shown or logged;
// the App secret is used once for the exchange and not saved.
//
//   node meta-token.mjs
//
// Run it again whenever meta-fetch.mjs reports an expired or invalid token (a password change or a
// removed Page role cancels the token).
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const VERSION = process.env.META_GRAPH_VERSION || "v23.0";
const HERE = path.dirname(fileURLToPath(import.meta.url));

function ask(question, { hidden = false } = {}) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) {
      // Print the question, then swallow the echo of every key typed or pasted
      rl._writeToOutput = (s) => {
        if (s.includes(question)) process.stdout.write(question);
        else if (s.includes("\n") || s.includes("\r")) process.stdout.write("\n");
      };
    }
    rl.question(question, (answer) => {
      rl.close();
      if (hidden) process.stdout.write(answer ? "(received)\n" : "\n");
      resolve(answer.trim());
    });
  });
}

async function graph(pathname, params, token) {
  const url = new URL(`https://graph.facebook.com/${VERSION}/${pathname}`);
  for (const [k, v] of Object.entries(params ?? {})) url.searchParams.set(k, v);
  const res = await fetch(url, token ? { headers: { Authorization: `Bearer ${token}` } } : undefined);
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.error) throw new Error(body.error?.message ?? `HTTP ${res.status}`);
  return body;
}

/** Set KEY=value lines in an env file, keeping every other line as it is */
function saveEnv(file, values) {
  let text = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
  for (const [key, value] of Object.entries(values)) {
    const line = `${key}=${value}`;
    const re = new RegExp(`^${key}=.*$`, "m");
    text = re.test(text) ? text.replace(re, line) : `${text.replace(/\n?$/, "\n")}${line}\n`;
  }
  fs.writeFileSync(file, text, { mode: 0o600 });
  fs.chmodSync(file, 0o600);
}

/** The SEO agents on this server: every ~/.seo-agent* folder with an env file */
function agents() {
  return fs.readdirSync(os.homedir())
    .filter((d) => d.startsWith(".seo-agent") && fs.existsSync(path.join(os.homedir(), d, "env")))
    .map((d) => {
      const home = path.join(os.homedir(), d);
      const conf = fs.existsSync(path.join(home, "kit", "site.conf")) ? fs.readFileSync(path.join(home, "kit", "site.conf"), "utf8") : "";
      return { home, name: conf.match(/^SITE_NAME="?([^"\n]+)"?/m)?.[1] ?? d };
    });
}

console.log("Facebook Page access for the SEO agents. Paste each value and press Enter (secrets stay hidden).\n");
const appId = await ask("App ID: ");
const appSecret = await ask("App secret: ", { hidden: true });
const shortToken = await ask("User token from Graph API Explorer: ", { hidden: true });
if (!appId || !appSecret || !shortToken) {
  console.log("Missing a value; nothing saved.");
  process.exit(1);
}

try {
  // 1. Short-lived user token (1-2 hours) → long-lived user token (60 days)
  const long = await graph("oauth/access_token", {
    grant_type: "fb_exchange_token",
    client_id: appId,
    client_secret: appSecret,
    fb_exchange_token: shortToken,
  });
  // 2. Page tokens made from a long-lived user token do not expire
  const { data: pages = [] } = await graph(
    "me/accounts",
    { fields: "id,name,access_token,instagram_business_account{id,username}", limit: "100" },
    long.access_token,
  );
  if (!pages.length) throw new Error("this token sees no Pages: in Graph API Explorer, tick pages_show_list and choose the Pages when Facebook asks");
  console.log("\nPages this account manages:");
  pages.forEach((p, i) => console.log(`  ${i + 1}. ${p.name}${p.instagram_business_account ? ` (Instagram @${p.instagram_business_account.username})` : " (no Instagram linked)"}`));

  for (const agent of agents()) {
    const pick = await ask(`\nWhich Page belongs to ${agent.name}? Number, or Enter to skip: `);
    const page = pages[Number(pick) - 1];
    if (!page) {
      console.log(`  ${agent.name}: skipped`);
      continue;
    }
    const debug = await graph("debug_token", { input_token: page.access_token }, `${appId}|${appSecret}`).catch(() => null);
    const expires = debug?.data?.expires_at;
    saveEnv(path.join(agent.home, "env"), {
      META_PAGE_ID: page.id,
      META_PAGE_TOKEN: page.access_token,
      META_IG_ID: page.instagram_business_account?.id ?? "",
    });
    console.log(`  ${agent.name}: saved ${page.name}${expires === 0 ? ", token never expires" : expires ? `, token expires ${new Date(expires * 1000).toISOString().slice(0, 10)}` : ""}`);
    // Test it right away with the same tool the agent uses
    const env = { ...process.env, SEO_AGENT_HOME: agent.home, META_PAGE_ID: page.id, META_PAGE_TOKEN: page.access_token, META_IG_ID: page.instagram_business_account?.id ?? "" };
    spawnSync(process.execPath, [path.join(HERE, "meta-fetch.mjs"), "--check"], { env, stdio: "inherit" });
  }
  console.log("\nDone. You can delete the app secret from your clipboard; it was not saved.");
} catch (e) {
  console.log(`\nNothing saved: ${e.message}`);
  process.exit(1);
}
