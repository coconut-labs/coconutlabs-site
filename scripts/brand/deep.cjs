/* Depth pictures of the turns of one thing, to the one sheet that lib/spin.ts
   reads: five across, 320 px each, grey. A depth is 0 to 1, and null where there
   is nothing. The outline is grown outwards, so that when a picture is moved by
   its depth the edge goes with the thing and not with the ground. */
const sharp = require("sharp");

const CELL = 320;
const ACROSS = 5;

function grow(z, has, w, passes) {
  let edge = has;
  for (let p = 0; p < passes; p++) {
    const now = Uint8Array.from(edge);
    for (let i = 0; i < z.length; i++) {
      if (edge[i]) continue;
      const x = i % w;
      let sum = 0;
      let n = 0;
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]]) {
        const k = i + dx + dy * w;
        if (x + dx < 0 || x + dx >= w || k < 0 || k >= z.length || !edge[k]) continue;
        sum += z[k];
        n++;
      }
      if (n) {
        z[i] = sum / n;
        now[i] = 1;
      }
    }
    edge = now;
  }
  for (let i = 0; i < z.length; i++) if (!edge[i]) z[i] = 0.5;
}

/** `cells`: one { z: Float32Array, has: Uint8Array } per turn, each `size` square. */
exports.sheet = async (cells, size, file) => {
  const parts = await Promise.all(
    cells.map(async ({ z, has }, i) => {
      grow(z, has, size, 45);
      const grey = Buffer.from(Uint8Array.from(z, (v) => Math.round(Math.min(1, Math.max(0, v)) * 255)));
      const input = await sharp(grey, { raw: { width: size, height: size, channels: 1 } }).resize(CELL, CELL, { kernel: "linear" }).toColourspace("srgb").png().toBuffer();
      return { input, left: (i % ACROSS) * CELL, top: Math.floor(i / ACROSS) * CELL };
    }),
  );
  await sharp({ create: { width: ACROSS * CELL, height: Math.ceil(cells.length / ACROSS) * CELL, channels: 3, background: "#808080" } })
    .composite(parts)
    .avif({ quality: 82, effort: 5, chromaSubsampling: "4:4:4" })
    .toFile(file);
};
