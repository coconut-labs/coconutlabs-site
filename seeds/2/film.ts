import type { Film } from "@/lib/film";

/* One shot from scripts/brand/seed2/coconut.py. The object is two thirds of the
   way across, except while all of it is laid out. */
export const FILM: Film = {
  dir: "/seeds/2/film",
  frames: 96,
  rest: [0.07, 0.44, 0.615, 0.755, 0.885, 1],
  phone: [
    [0, 0.67, 0.5],
    [0.22, 0.67, 0.54],
    [0.4, 0.54, 0.86],
    [0.48, 0.54, 0.86],
    [0.59, 0.67, 0.52],
    [1, 0.67, 0.5],
  ],
  // Laid out, it makes room for the names under it.
  wide: [
    [0, 0, 1],
    [0.34, 0, 1],
    [0.42, 0.035, 0.92],
    [0.46, 0.035, 0.92],
    [0.52, 0, 1],
  ],
};
