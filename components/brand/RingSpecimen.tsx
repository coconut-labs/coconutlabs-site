import { RING_VIEWBOX } from "@/lib/brand/ring";
import { RingRender } from "./RingRender";
import { Turned } from "./Turned";

/* Ironwright as a labelled specimen. The order is the order the data moves in:
   from the rim, where the old files are, inward to the hollow, where the
   decision happens. Hidden from assistive tech because the page says the same
   four steps in text. */
const PARTS = [
  { n: "1", name: "legacy files", dot: [-79, -58], bend: [-97, -84], end: [-118, -84], side: "left" },
  { n: "2", name: "lakehouse", dot: [-66, 48], bend: [-97, 84], end: [-118, 84], side: "left" },
  { n: "3", name: "ontology", dot: [66, -45], bend: [97, -84], end: [112, -84], side: "right" },
  { n: "4", name: "agent decides", dot: [30, 22], bend: [97, 84], end: [112, 84], side: "right" },
] as const;

export function RingSpecimen() {
  return (
    <>
      <RingRender material="iron" />
      <Turned>
        <svg aria-hidden="true" className="ring-overlay ring-leaders" focusable="false" viewBox={RING_VIEWBOX}>
          {PARTS.map((p, i) => (
            <g key={p.n} style={{ "--i": i } as React.CSSProperties}>
              <polyline
                className="leader"
                pathLength={1}
                points={[p.dot, p.bend, p.end].map((q) => q.join(",")).join(" ")}
              />
              <circle className="leader-dot" cx={p.dot[0]} cy={p.dot[1]} r={1.7} />
              <text
                className="leader-text"
                textAnchor={p.side === "left" ? "end" : "start"}
                x={p.end[0] + (p.side === "left" ? -3 : 3)}
                y={p.end[1] + 1.8}
              >
                {p.n} {p.name}
              </text>
            </g>
          ))}
        </svg>
      </Turned>
    </>
  );
}
