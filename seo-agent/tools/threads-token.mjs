#!/usr/bin/env node
// One-time setup, run by the owner in a terminal on the server: saves the shop's Threads token
// (The Butter Club) in the House of Senses agent's env file (owner-only, chmod 600), so that
// threads-fetch.mjs can copy its posts every hour. The token is typed here, hidden, never shown
// or logged. A short-lived token (1 hour) is exchanged for a long-lived one (60 days) with the
// Threads app secret, which is used once and not saved; threads-fetch.mjs then refreshes the
// token every week, so it does not expire as long as the agent runs.
//
//   node threads-token.mjs
//
// Run it again if threads-fetch.mjs reports an expired or invalid token.
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { HOME } from "./siteconf.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));

function ask(question, { hidden = false } = {}) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) {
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

async function get(url, token) {
  const res = await fetch(url, token ? { headers: { Authorization: `Bearer ${token}` } } : {});
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.error) throw new Error(body.error?.message ?? `HTTP ${res.status}`);
  return body;
}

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

console.log("Threads token for the shop downstairs (saved for the agent in " + HOME + ").");
let token = await ask("Paste the Threads access token: ", { hidden: true });
if (!token) process.exit(1);
let me;
try {
  me = await get("https://graph.threads.net/v1.0/me?fields=id,username", token);
} catch (e) {
  console.log(`That token does not work: ${e.message}`);
  process.exit(1);
}
console.log(`It reads @${me.username}.`);
const secret = await ask("Threads app secret, to make it last 60 days (Enter to skip if it is already a long-lived token): ", { hidden: true });
if (secret) {
  const url = new URL("https://graph.threads.net/access_token");
  url.searchParams.set("grant_type", "th_exchange_token");
  url.searchParams.set("client_secret", secret);
  url.searchParams.set("access_token", token);
  try {
    const long = await get(url);
    token = long.access_token;
    console.log(`Exchanged: valid ${Math.round((long.expires_in ?? 0) / 86400)} days, refreshed weekly by the agent.`);
  } catch (e) {
    console.log(`Exchange failed (${e.message}); saving the token as it is.`);
  }
}
const env = path.join(HOME, "env");
saveEnv(env, { THREADS_TOKEN: token, THREADS_TOKEN_SAVED_AT: new Date().toISOString() });
console.log(`Saved in ${env}. First copy of the posts:`);
spawnSync(process.execPath, [path.join(HERE, "threads-fetch.mjs")], {
  env: { ...process.env, SEO_AGENT_HOME: HOME, THREADS_TOKEN: token, THREADS_TOKEN_SAVED_AT: new Date().toISOString() },
  stdio: "inherit",
});
