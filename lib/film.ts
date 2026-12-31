import type { Spin } from "./spin";

/* How a scroll plays a film. Each step of the page has a moment in the film
   where the camera rests, and the scroll plays the part between two. */

export type Film = {
  /** Folder under /public: `dir/WIDTH/NNN.avif`. */
  dir: string;
  /** The width it is played in, and the one it is held still in. */
  play: number;
  hold: number;
  frames: number;
  /** The resting moment of each step, 0 to 1. */
  rest: readonly number[];
  /** Where the object is on a phone: [moment, its centre across the frame,
      how much of the frame's width it needs]. */
  phone: readonly Key[];
  /** Beside the words the frame fills the window: [moment, how far it is moved
      up as a part of its height, its size]. */
  wide: readonly Key[];
  /** What can be done at each step. `spin` turns the thing the step is about,
      with the pointer and with a drag. `opens` is a moment of the film: there
      a drag plays towards it instead. */
  steps: readonly { spin?: Spin; opens?: number }[];
  /** The part of the frame's width that a spin is a picture of. */
  crop: readonly [left: number, width: number];
};

type Key = readonly [moment: number, a: number, b: number];

/** Part of a step that is held still at each end, so its text can be read. */
const HOLD = 0.2;

/** Where in the film a scroll position is. `steps` is scroll in steps. */
export function filmAt(rest: readonly number[], steps: number): number {
  const last = rest.length - 1;
  const s = Math.min(last, Math.max(0, steps));
  const i = Math.min(last - 1, Math.floor(s));
  const f = Math.min(1, Math.max(0, (s - i - HOLD) / (1 - 2 * HOLD)));
  const eased = f * f * (3 - 2 * f);
  return rest[i]! + (rest[i + 1]! - rest[i]!) * eased;
}

/** The film with a hand on it: where the step opens to something, dragged
    either way it plays towards that. */
export function pulled(rest: readonly number[], opens: readonly (number | undefined)[], steps: number, pull: number): number {
  const at = filmAt(rest, steps);
  const to = opens[Math.min(rest.length - 1, Math.max(0, Math.round(steps)))];
  return to === undefined ? at : at + (to - at) * Math.min(1, Math.abs(pull));
}

/** How much a scroll position is where the camera rests, 0 to 1. The film must
    be back on its own frame before it moves on, so this is 0 a little early. */
export function restingAt(steps: number): number {
  return Math.min(1, Math.max(0, (HOLD - Math.abs(steps - Math.round(steps))) / 0.08));
}

export const frameAt = (frames: number, film: number): number =>
  Math.round(Math.min(1, Math.max(0, film)) * (frames - 1));

/** Every eighth frame first, then the gaps, so a fast scroll has something
    close to show long before the last file is in. */
export function loadOrder(frames: number): number[] {
  const out = new Set<number>();
  for (const step of [8, 4, 2, 1]) {
    for (let i = 0; i < frames; i += step) out.add(i);
    out.add(frames - 1);
  }
  return [...out];
}

/** Straight lines between keyframes. */
export function between(keys: readonly Key[], t: number): [number, number] {
  const after = keys.findIndex((k) => k[0] >= t);
  if (after <= 0) {
    const k = keys[after === 0 ? 0 : keys.length - 1]!;
    return [k[1], k[2]];
  }
  const a = keys[after - 1]!;
  const b = keys[after]!;
  const f = (t - a[0]) / (b[0] - a[0]);
  return [a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}
