#!/usr/bin/env node
/* Stills from machine.py, rendered at 3840 px, to what the page loads:
     node scripts/brand/seed3/stills.cjs RENDERS_DIR public/seeds/3/still */
const fs = require("node:fs");
const sharp = require("sharp");

const [src, out] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
(async () => {
  for (const f of fs.readdirSync(src).filter((n) => n.endsWith(".png")))
    for (const w of [900, 1600, 2400]) await sharp(`${src}/${f}`).resize(w).avif({ quality: 60, effort: 5 }).toFile(`${out}/${f.replace(".png", "")}-${w}.avif`);
})();
