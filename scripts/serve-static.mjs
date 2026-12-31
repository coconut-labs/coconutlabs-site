#!/usr/bin/env node
/* serve-static.mjs <dir> <port> [seed]: an exported site on localhost, with the
   clean addresses, _redirects and 404 page Cloudflare would give it. For tests
   and for looking; not a server for anything else. */
import { createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";

const [dir = "out", port = "4300", seed = "1"] = process.argv.slice(2);
const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".svg": "image/svg+xml", ".avif": "image/avif", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg",
  ".woff2": "font/woff2", ".xml": "application/xml", ".txt": "text/plain; charset=utf-8", ".glb": "model/gltf-binary",
  ".mp4": "video/mp4",
};
const redirects = existsSync(join(dir, "_redirects"))
  ? readFileSync(join(dir, "_redirects"), "utf8").split("\n").map((l) => l.trim().split(/\s+/)).filter((r) => r.length >= 2 && !r[0].startsWith("#"))
  : [];

createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (path === "/_seeds") {
    res.setHeader("content-type", "application/json");
    return res.end(JSON.stringify({ seeds: ["1", "2", "3"], live: "1", showing: seed }));
  }
  const rule = redirects.find(([from]) => from === path);
  if (rule) {
    res.writeHead(Number(rule[2] ?? 302), { location: rule[1] });
    return res.end();
  }
  const base = join(dir, normalize(path));
  for (const file of [base, `${base}.html`, join(base, "index.html")]) {
    if (existsSync(file) && statSync(file).isFile()) {
      res.setHeader("content-type", TYPES[extname(file)] ?? "application/octet-stream");
      return createReadStream(file).pipe(res);
    }
  }
  res.writeHead(404, { "content-type": "text/html; charset=utf-8" });
  createReadStream(join(dir, "404.html")).pipe(res);
}).listen(Number(port), "127.0.0.1");
