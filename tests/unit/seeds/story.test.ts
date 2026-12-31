import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { between, type Film, filmAt, frameAt, loadOrder } from "@/lib/film";
import { FILM as FILM_2 } from "@/seeds/2/film";

const FILMS: [string, Film][] = [["2", FILM_2]];

describe.each(FILMS)("seed %s: the film follows the scroll", (_, film) => {
  it("rests at each step and never runs backwards", () => {
    film.rest.forEach((t, i) => {
      expect(filmAt(film.rest, i)).toBeCloseTo(t, 6);
      expect(filmAt(film.rest, i + 0.15)).toBeCloseTo(t, 6);
    });
    let last = -1;
    for (let s = -1; s < 8; s += 0.01) {
      const t = filmAt(film.rest, s);
      expect(t).toBeGreaterThanOrEqual(last);
      last = t;
    }
  });

  it("always names a frame that exists", () => {
    for (const t of [-1, 0, 0.5, 1, 2]) {
      expect(frameAt(film.frames, t)).toBeGreaterThanOrEqual(0);
      expect(frameAt(film.frames, t)).toBeLessThan(film.frames);
    }
  });

  it("has every frame, in both sizes", () => {
    for (let n = 0; n < film.frames; n++) {
      for (const size of ["l", "s"]) {
        const file = `public${film.dir}/${size}/${String(n).padStart(3, "0")}.avif`;
        expect(existsSync(file), file).toBe(true);
      }
    }
  });

  it("loads every frame once, the first one first and the ends early", () => {
    const order = loadOrder(film.frames);
    expect([...order].sort((a, b) => a - b)).toEqual(Array.from({ length: film.frames }, (_, i) => i));
    expect(order[0]).toBe(0);
    expect(order.indexOf(film.frames - 1)).toBeLessThan(film.frames / 8 + 1);
  });

  it("keeps the object on a phone's screen for the whole film", () => {
    for (let t = 0; t <= 1; t += 0.01) {
      const [cx, width] = between(film.phone, t);
      expect(cx - width / 2).toBeGreaterThan(0.05);
      expect(width).toBeGreaterThan(0.3);
      expect(width).toBeLessThanOrEqual(1);
    }
  });
});
