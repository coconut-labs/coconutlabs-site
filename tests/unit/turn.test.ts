import { describe, expect, it } from "vitest";
import { filmAt, pulled, restingAt } from "@/lib/film";
import { pickFrames, widthsFor } from "@/lib/spin";
import { leanAt, settle } from "@/lib/turn";

describe("lean", () => {
  it("is level at the top of a page nobody has touched", () => {
    expect(leanAt(null, 0)).toEqual({ tip: 0, wave: 0 });
  });
  it("goes to the pointer, and never all the way", () => {
    expect(leanAt(0.5, 0).tip).toBe(0);
    expect(leanAt(1, 0).tip).toBe(0.5);
    expect(leanAt(0, 0).tip).toBe(-0.5);
  });
  it("follows the scroll more where there is no pointer", () => {
    expect(Math.abs(leanAt(null, 0.4).wave)).toBeGreaterThan(Math.abs(leanAt(0.5, 0.4).wave));
  });
});

describe("letting go", () => {
  it.each([4, 8.3, 16.7, 50, 100])("comes home at %s ms a frame", (ms) => {
    let [at, speed] = [1, 0];
    for (let t = 0; t < 1600; t += ms) [at, speed] = settle(at, speed, ms);
    expect(Math.abs(at)).toBeLessThan(0.02);
  });
});

describe("pulling the film", () => {
  const rest = [0.1, 0.4, 0.7];
  const opens = [0.3, 0.2, undefined];
  it("leaves it alone when nobody is", () => {
    for (const s of [0, 1, 1.5, 2]) expect(pulled(rest, opens, s, 0)).toBe(filmAt(rest, s));
  });
  it("plays to what the step opens to, whichever way it is dragged", () => {
    expect(pulled(rest, opens, 0, 1)).toBeCloseTo(0.3);
    expect(pulled(rest, opens, 0, -1)).toBeCloseTo(0.3);
    expect(pulled(rest, opens, 1, 0.5)).toBeCloseTo(0.3);
  });
  it("stays where it is at a step that turns", () => {
    expect(pulled(rest, opens, 2, 1)).toBe(0.7);
  });
  it("is at rest in the middle of a step, and lets go before the film moves on", () => {
    expect(restingAt(2.05)).toBe(1);
    expect(restingAt(1.95)).toBe(1);
    expect(restingAt(2.2)).toBeCloseTo(0);
    expect(restingAt(1.5)).toBe(0);
  });
});

describe("the pictures of a thing that turns", () => {
  it("shows one that is at least as large as the space, give or take a phone's pixels", () => {
    expect(widthsFor([600, 1200, 2400], 426)).toEqual({ sharp: 600, quick: 600 });
    expect(widthsFor([600, 1200, 2400], 960)).toEqual({ sharp: 1200, quick: 600 });
    expect(widthsFor([600, 1200, 2400], 2160)).toEqual({ sharp: 2400, quick: 1200 });
    expect(widthsFor([600, 1200, 2400], 5000)).toEqual({ sharp: 2400, quick: 1200 });
  });
  it("mixes the two beside a turn, and never one that is far off", () => {
    expect(pickFrames([11, 12, 13], 12.25)).toEqual({ a: 12, b: 13, mix: 0.25 });
    expect(pickFrames([12], 12)).toEqual({ a: 12, b: 12, mix: 0 });
    expect(pickFrames([4, 20], 6)).toEqual({ a: 4, b: 4, mix: 0 });
    expect(pickFrames([4], 9)).toEqual({ a: 4, b: 4, mix: 0 });
    expect(pickFrames([], 9)).toBeNull();
  });
});
