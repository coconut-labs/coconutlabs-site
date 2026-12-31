#!/usr/bin/env node
/* Stills from machine.py to what the page loads:
     node scripts/brand/seed3/stills.cjs RENDERS_DIR public/seeds/3/still */
const fs = require("node:fs");
const sharp = require("sharp");

const [src, out] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
Promise.all(
  fs.readdirSync(src).filter((f) => f.endsWith(".png")).map((f) =>
    sharp(`${src}/${f}`).avif({ quality: 60, effort: 5 }).toFile(`${out}/${f.replace(".png", ".avif")}`),
  ),
);
