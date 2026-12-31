#!/usr/bin/env node
/* Puts a brand seed, or the router in front of them, on rebrand.coconutlabs.org.

     node scripts/rebrand-deploy.mjs seed 2      build seed 2 and upload it
     node scripts/rebrand-deploy.mjs router      the router, with LIVE_SEED as
                                                 workers/rebrand/wrangler.jsonc has it

   "seed 2 --dry" builds and checks it, and uploads nothing.

   A new seed needs both, once: upload it, add its line to wrangler.jsonc, then
   deploy the router. After that the seed deploys alone. The router needs
   IRONWRIGHT_ORIGIN in the environment, the address the demo runs on. It is not
   in the repo. */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const [what, n, ...rest] = process.argv.slice(2);
const run = (cmd, args, env = {}) =>
  execFileSync(cmd, args, { stdio: "inherit", env: { ...process.env, ...env } });
const wrangler = (...args) => run("npx", ["--yes", "wrangler@4", "deploy", ...args]);

if (what === "seed" && /^[1-9]$/.test(n ?? "")) {
  const env = { STATIC_PREVIEW: "1", NEXT_PUBLIC_SITE_URL: "https://coconutlabs.org", SEED: n };
  run("npx", ["next", "build"], env);
  run("node", ["scripts/rebrand-static.mjs"], env);
  // A build that says it is seed 2 and shows seed 1 has happened. The headline
  // is the seed's own, so look for that.
  const headline = readFileSync(`seeds/${n}/headline.ts`, "utf8").match(/HEADLINE = "(.+)"/)[1];
  if (!readFileSync("out/index.html", "utf8").includes(headline)) {
    console.error(`rebrand-deploy: out/ is not seed ${n}, its home page does not say "${headline}"`);
    process.exit(1);
  }
  if (rest.includes("--dry")) process.exit(0);
  wrangler("-c", "workers/rebrand/seed.wrangler.jsonc", "--name", `coconutlabs-seed-${n}`);
} else if (what === "router") {
  const origin = process.env.IRONWRIGHT_ORIGIN;
  if (!origin) {
    console.error("rebrand-deploy: set IRONWRIGHT_ORIGIN first, or the Ironwright demo goes dark.");
    process.exit(1);
  }
  wrangler("-c", "workers/rebrand/wrangler.jsonc", "--var", `IRONWRIGHT_ORIGIN:${origin}`);
} else {
  console.error("usage: rebrand-deploy.mjs seed <1-9> | router");
  process.exit(1);
}
