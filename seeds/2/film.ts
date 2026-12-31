import type { Film } from "@/lib/film";
import { SPINS } from "./spins";

/* One shot from scripts/brand/seed2/coconut.py. The object is two thirds of the
   way across, except while all of it is laid out. */
export const FILM: Film = {
  dir: "/seeds/2/film",
  frames: 96,
  play: 1920,
  hold: 3840,
  rest: [7 / 95, 0.44, 0.615, 0.755, 0.885, 1],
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
  // It cracks open in the hand, and laid out it closes up. A single layer turns.
  steps: [
    { spin: SPINS.whole, opens: 0.235 },
    { opens: 0.27 },
    { spin: SPINS.husk },
    { spin: SPINS.shell },
    { spin: SPINS.flesh },
    { spin: SPINS.water },
  ],
  crop: [516 / 1440, 900 / 1440],
};
