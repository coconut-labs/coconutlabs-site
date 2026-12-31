#!/usr/bin/env node
/* Writes Cloudflare's _redirects and _headers into out/ after a static
   preview build (STATIC_PREVIEW=1 next build).

   The redirects come from next.config.ts, so there is one list. An export
   cannot carry rewrites, so /live, which production proxies to a Worker,
   becomes a redirect to the live site here. The preview must not be indexed:
   it is the same content as coconutlabs.org, whose canonicals it keeps. */
import { existsSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createJiti } from "jiti";

const OUT = "out";
const LIVE = "https://coconutlabs.org";
const MAX_ASSET = 25 * 1024 * 1024;

if (!existsSync(join(OUT, "index.html"))) {
  console.error("rebrand-static: no out/index.html. Run STATIC_PREVIEW=1 next build first.");
  process.exit(1);
}

// Every seed's files are in public/. This build only needs its own.
if (existsSync(join(OUT, "seeds"))) {
  for (const n of readdirSync(join(OUT, "seeds"))) {
    if (n !== (process.env.SEED ?? "1")) rmSync(join(OUT, "seeds", n), { recursive: true });
  }
}

// The rings turn on seed 1's pages only.
if ((process.env.SEED ?? "1") !== "1") rmSync(join(OUT, "brand", "turn"), { recursive: true, force: true });

const jiti = createJiti(import.meta.url);
const config = await jiti.import("../next.config.ts", { default: true });

const lines = ["/live " + LIVE + "/live 302", "/live/* " + LIVE + "/live/:splat 302"];
for (const r of await config.redirects()) {
  // Next writes /a/:slug, and Cloudflare reads the same placeholder syntax.
  lines.push(`${r.source} ${r.destination} ${r.permanent ? 301 : 302}`);
}
writeFileSync(join(OUT, "_redirects"), lines.join("\n") + "\n");

writeFileSync(
  join(OUT, "_headers"),
  [
    "/*",
    "  X-Robots-Tag: noindex, nofollow",
    "  X-Content-Type-Options: nosniff",
    "  Referrer-Policy: strict-origin-when-cross-origin",
    "",
    "/_next/static/*",
    "  Cache-Control: public, max-age=31536000, immutable",
    "",
    "/rss.xml",
    "  Content-Type: application/atom+xml; charset=utf-8",
    "",
  ].join("\n"),
);

const big = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p);
    else if (st.size > MAX_ASSET) big.push(`${p} ${(st.size / 1048576).toFixed(1)} MiB`);
  }
})(OUT);
if (big.length) {
  console.error("rebrand-static: over the 25 MiB asset limit\n" + big.join("\n"));
  process.exit(1);
}
console.log(`rebrand-static: ${lines.length} redirects, headers written`);
