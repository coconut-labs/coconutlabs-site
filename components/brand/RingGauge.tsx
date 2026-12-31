import { dialPoint, RING, RING_VIEWBOX, ringTicks } from "@/lib/brand/ring";

const TICKS = ringTicks(100);

/** The ring as a dial. One tick is one millisecond, 0 at the top, clockwise to
    100. `live` paints the reading orange; without it the reading is ink. */
export function RingGauge({
  ms,
  shown,
  live,
  marker,
  label,
}: {
  ms: number;
  /** What the centre prints. Differs from `ms` only while it counts. */
  shown?: number;
  live: boolean;
  marker?: { ms: number; label: string };
  label?: string;
}) {
  const at = marker ? marker.ms / 100 : 0;
  const a = dialPoint(at, RING.R + 2);
  const b = dialPoint(at, RING.R + 13);
  return (
    <svg
      aria-hidden="true"
      className="ring-overlay ring-gauge"
      data-live={live ? "" : undefined}
      focusable="false"
      viewBox={RING_VIEWBOX}
    >
      {TICKS.map((t, i) => (
        <line
          className="tick"
          data-on={i < ms ? "" : undefined}
          key={i}
          style={{ "--i": i } as React.CSSProperties}
          x1={t.x1}
          x2={t.x2}
          y1={t.y1}
          y2={t.y2}
        />
      ))}
      {marker ? (
        <g className="gauge-marker">
          <line x1={a.x} x2={b.x} y1={a.y} y2={b.y} />
          <text textAnchor="middle" x={b.x} y={b.y + 7.5}>
            {marker.label}
          </text>
        </g>
      ) : null}
      <text className="gauge-value" textAnchor="middle" x={RING.cx} y={RING.cy + 9}>
        {(shown ?? ms).toFixed(1)}
      </text>
      {label ? (
        <text className="gauge-label" textAnchor="middle" x={RING.cx} y={RING.cy + 22}>
          {label}
        </text>
      ) : null}
    </svg>
  );
}
