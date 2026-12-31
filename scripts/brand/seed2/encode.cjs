#!/usr/bin/env node
/* Frames from coconut.py to what the page loads.

     node scripts/brand/seed2/encode.cjs FRAMES_DIR public/seeds/2

   FRAMES_DIR has film/NNN.png at 3840 x 2400, turn/NAME/NN.png at 2400 x 2400
   (the square of the film the thing is in, at the same scale) and
   depth/NAME/NN.png. Files that are there already are left alone, so this can
   be run while the frames are still coming in. */
const fs = require("node:fs");
const sharp = require("sharp");
const deep = require("../deep.cjs");

const [src, out] = process.argv.slice(2);
const list = (d) => (fs.existsSync(d) ? fs.readdirSync(d).sort() : []);
const jobs = [];
/** One picture at each width, from the largest down, so nothing is ever enlarged. */
const make = (from, to, width, quality, how = {}) => {
  if (fs.existsSync(to)) return;
  fs.mkdirSync(to.slice(0, to.lastIndexOf("/")), { recursive: true });
  jobs.push(async () => {
    const i = sharp(from);
    const { width: w } = await i.metadata();
    if (w < width) throw new Error(`${from} is only ${w} wide`);
    await i.resize(how.square ? { width, height: width, fit: "contain", background: "#0000" } : { width }).avif({ quality, effort: 4 }).toFile(`${to}.part`);
    fs.renameSync(`${to}.part`, to);
  });
};

(async () => {
  // The newest one may still be being written.
  const done = (d) => list(d).filter((f) => f.endsWith(".png") && Date.now() - fs.statSync(`${d}/${f}`).mtimeMs > 5000);
  for (const f of done(`${src}/film`)) {
    const n = f.slice(0, -4);
    make(`${src}/film/${f}`, `${out}/film/3840/${n}.avif`, 3840, 55);
    make(`${src}/film/${f}`, `${out}/film/1920/${n}.avif`, 1920, 44);
    if (n === "042") for (const w of [900, 1600, 2400]) make(`${src}/film/${f}`, `${out}/still/apart-${w}.avif`, w, 58, { square: true });
  }
  for (const name of list(`${src}/turn`)) {
    for (const f of done(`${src}/turn/${name}`)) {
      const n = f.slice(0, -4);
      for (const [w, q] of [[2400, 55], [1200, 55], [600, 55]]) make(`${src}/turn/${name}/${f}`, `${out}/turn/${name}/${w}/${n}.avif`, w, q);
      if (n === "12") for (const w of [900, 1600, 2400]) make(`${src}/turn/${name}/${f}`, `${out}/still/${name}-${w}.avif`, w, 60);
    }
    const file = `${out}/turn/${name}/deep.avif`;
    if (!fs.existsSync(file)) {
      jobs.push(async () => {
        const cells = [];
        let size = 0;
        for (const f of list(`${src}/depth/${name}`)) {
          const { data, info } = await sharp(`${src}/depth/${name}/${f}`).toColourspace("rgb16").raw({ depth: "ushort" }).toBuffer({ resolveWithObject: true });
          const px = new Uint16Array(data.buffer, data.byteOffset, data.length / 2);
          size = info.width;
          cells.push({ z: Float32Array.from({ length: size * size }, (_, i) => px[i * info.channels] / 65535), has: Uint8Array.from({ length: size * size }, (_, i) => +(px[i * info.channels + info.channels - 1] > 32768)) });
        }
        fs.mkdirSync(`${out}/turn/${name}`, { recursive: true });
        await deep.sheet(cells, size, file);
      });
    }
  }
  console.log(jobs.length, "files");
  const work = async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) await job();
  };
  await Promise.all([work(), work(), work()]);
})();
