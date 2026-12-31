#!/usr/bin/env node
/* Frames from coconut.py to what the page loads.

     node scripts/brand/seed2/encode.cjs FRAMES_DIR public/seeds/2

   Two sizes of every frame, and one square still per project cut from the same
   film (the object sits two thirds of the way across). */
const fs = require("node:fs");
const sharp = require("sharp");

const [src, out] = process.argv.slice(2);
const FRAMES = 96;
const png = (i) => `${src}/${String(i).padStart(3, "0")}.png`;
const at = (t) => png(Math.round(t * (FRAMES - 1)));
const cut = (t) => sharp(at(t)).extract({ left: 515, top: 0, width: 900, height: 900 });

(async () => {
  for (const d of ["film/l", "film/s", "still"]) fs.mkdirSync(`${out}/${d}`, { recursive: true });
  const jobs = Array.from({ length: FRAMES }, (_, i) => i);
  const work = async () => {
    for (let i = jobs.shift(); i !== undefined; i = jobs.shift()) {
      const n = String(i).padStart(3, "0");
      await sharp(png(i)).avif({ quality: 52, effort: 4 }).toFile(`${out}/film/l/${n}.avif`);
      await sharp(png(i)).resize(864, 540).avif({ quality: 48, effort: 4 }).toFile(`${out}/film/s/${n}.avif`);
    }
  };
  await Promise.all([work(), work(), work(), work()]);
  const none = { r: 0, g: 0, b: 0, alpha: 0 };
  const stills = {
    whole: cut(0.03), cracked: cut(0.2), husk: cut(0.615), shell: cut(0.755), flesh: cut(0.885), water: cut(1),
    apart: sharp(at(0.44)).resize(900, 900, { fit: "contain", background: none }),
  };
  for (const [name, img] of Object.entries(stills)) await img.avif({ quality: 58, effort: 5 }).toFile(`${out}/still/${name}.avif`);
})();
