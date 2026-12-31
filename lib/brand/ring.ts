/* The Coconut Labs ring: a halved coconut seen from the cut side.
   One circle, one hollow, the hollow 13 units off centre. Every rendition
   (flat mark, gauge, construction drawing, rendered material) uses these
   numbers, and the renders share the same 212-unit frame, so they line up to
   the pixel when a scroll wipes one into the next. */

export const RING = { R: 100, r: 66, cx: 13, cy: -3, frame: 106 } as const;

export const RING_VIEWBOX = `${-RING.frame} ${-RING.frame} ${RING.frame * 2} ${RING.frame * 2}`;

/** The flat mark as one even-odd path. */
export const RING_PATH =
  `M${-RING.R} 0a${RING.R} ${RING.R} 0 1 0 ${RING.R * 2} 0a${RING.R} ${RING.R} 0 1 0 ${-RING.R * 2} 0Z` +
  `M${RING.cx - RING.r} ${RING.cy}a${RING.r} ${RING.r} 0 1 0 ${RING.r * 2} 0a${RING.r} ${RING.r} 0 1 0 ${-RING.r * 2} 0Z`;

const round = (n: number) => Math.round(n * 100) / 100;

/** Distance from the outer centre to the hollow's edge along a direction. */
export function hollowEdge(angle: number): number {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const along = dx * RING.cx + dy * RING.cy;
  return along + Math.sqrt(along * along - (RING.cx ** 2 + RING.cy ** 2 - RING.r ** 2));
}

export type Tick = { x1: number; y1: number; x2: number; y2: number };

/** `count` radial ticks clockwise from twelve o'clock, each one as long as the
    ring is thick at that angle. Together they draw the mark. */
export function ringTicks(count: number, pad = 3): Tick[] {
  return Array.from({ length: count }, (_, i) => {
    const a = -Math.PI / 2 + ((i + 0.5) / count) * Math.PI * 2;
    const from = hollowEdge(a) + pad;
    const to = RING.R - 1;
    return {
      x1: round(Math.cos(a) * from),
      y1: round(Math.sin(a) * from),
      x2: round(Math.cos(a) * to),
      y2: round(Math.sin(a) * to),
    };
  });
}

/** A point on the dial, `at` in 0..1 clockwise from twelve o'clock. */
export function dialPoint(at: number, radius: number): { x: number; y: number } {
  const a = -Math.PI / 2 + at * Math.PI * 2;
  return { x: round(Math.cos(a) * radius), y: round(Math.sin(a) * radius) };
}
