import type { Spin } from "@/lib/spin";

/* `coconut.py -- depth` prints the views, and encode.cjs makes the files. */
const spin = (name: string, up: number, k: number, inv: number): Spin => ({
  dir: `/seeds/2/turn/${name}`,
  frames: 25,
  sizes: [600, 1200, 2400],
  view: { up, k, inv },
});

export const SPINS = {
  whole: spin("whole", 14.55, 0.7235, 0.1163),
  cracked: spin("cracked", 15.17, 0.6783, 0.109),
  husk: spin("husk", 16, 0.8563, 0.1376),
  shell: spin("shell", 14, 1.0303, 0.1656),
  flesh: spin("flesh", 18, 1.1411, 0.1834),
  water: spin("water", 10, 1.3827, 0.2222),
};
