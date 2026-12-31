import { RING, RING_VIEWBOX } from "@/lib/brand/ring";

/* How the mark is drawn, with the construction lines left in. The figures on
   it are the real ones from lib/brand/ring.ts. */
export function RingConstruction() {
  const { R, r, cx, cy } = RING;
  const handles = [
    [-R, -R],
    [R, -R],
    [-R, R],
    [R, R],
  ] as const;
  return (
    <svg aria-hidden="true" className="ring-overlay ring-construction" focusable="false" viewBox={RING_VIEWBOX}>
      <g className="guides">
        <rect height={R * 2} pathLength={1} width={R * 2} x={-R} y={-R} />
        <line pathLength={1} x1={-R - 26} x2={R + 26} y1={0} y2={0} />
        <line pathLength={1} x1={0} x2={0} y1={-R - 22} y2={R + 22} />
        <line pathLength={1} x1={cx} x2={cx} y1={cy - r - 14} y2={cy + r + 14} />
        <line pathLength={1} x1={cx - r - 10} x2={cx + r + 10} y1={cy} y2={cy} />
      </g>
      <circle className="cut" cx={0} cy={0} pathLength={1} r={R} />
      <circle className="cut" cx={cx} cy={cy} pathLength={1} r={r} />
      <g className="notes">
        <line x1={0} x2={-R * Math.SQRT1_2} y1={0} y2={R * Math.SQRT1_2} />
        <text x={-66} y={44}>
          R 100
        </text>
        <line x1={cx} x2={cx + r * Math.SQRT1_2} y1={cy} y2={cy - r * Math.SQRT1_2} />
        <text x={cx + 18} y={cy - 30}>
          r 66
        </text>
        <text x={cx + 4} y={cy + 9}>
          13 off centre
        </text>
      </g>
      <g className="handles">
        {handles.map(([x, y]) => (
          <rect height={5} key={`${x}${y}`} width={5} x={x - 2.5} y={y - 2.5} />
        ))}
        <circle cx={0} cy={0} r={1.6} />
        <circle cx={cx} cy={cy} r={1.6} />
      </g>
    </svg>
  );
}
