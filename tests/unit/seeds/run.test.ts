import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { HEAVY, QUIET, Run, type TrackFile } from "@/seeds/3/run";

const track = JSON.parse(readFileSync("public/seeds/3/track.json", "utf8")) as TrackFile;
const start = (limit: boolean, seconds: number) => {
  const run = new Run(track);
  run.limit = limit;
  run.warm(seconds);
  return run;
};
const p = { x: 0, y: 0, z: 0 };

describe("seed 3: the marble machine", () => {
  it("keeps going, with a steady number of marbles", () => {
    const run = start(true, 60);
    const at60 = run.passed;
    expect(run.marbles.length).toBeGreaterThan(15);
    run.warm(120);
    expect(run.passed).toBeGreaterThan(at60 + 40);
    expect(run.marbles.length).toBeLessThan(120);
  });

  it("refuses only the heavy user, and only with the limit on", () => {
    const on = start(true, 90);
    expect(on.refused).toBeGreaterThan(20);
    expect(on.marbles.filter((m) => m.seg === "r").every((m) => m.kind === HEAVY)).toBe(true);
    expect(start(false, 90).refused).toBe(0);
  });

  it("makes the quiet one queue when there is no limit", () => {
    const waiting = (run: Run) => run.marbles.filter((m) => m.tube < 0 && (m.seg === "b" || m.seg === "a")).length;
    expect(waiting(start(false, 120))).toBeGreaterThan(waiting(start(true, 120)) + 5);
  });

  it("never puts two marbles in the same place, nor one off its track", () => {
    for (const limit of [true, false]) {
      const run = start(limit, 30);
      for (let i = 0; i < 40; i++) {
        run.warm(0.7);
        const all = run.marbles.map((m) => ({ ...run.place(m, { ...p }), seg: m.seg, tube: m.tube }));
        for (const a of all) for (const v of [a.x, a.y, a.z]) expect(Number.isFinite(v)).toBe(true);
        for (const a of all) {
          for (const b of all) {
            if (a === b || a.seg !== b.seg || a.tube !== b.tube) continue;
            expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), `${a.seg} ${a.tube}`).toBeGreaterThan(track.r * 1.2);
          }
        }
      }
    }
  });

  it("lets both users through", () => {
    const run = start(true, 120);
    const counted = run.marbles.filter((m) => m.tube >= 0);
    expect(counted.some((m) => m.kind === QUIET)).toBe(true);
    expect(counted.some((m) => m.kind === HEAVY)).toBe(true);
  });
});
