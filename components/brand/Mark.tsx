import { RING_PATH, RING_VIEWBOX } from "@/lib/brand/ring";

/** The flat ring. Takes the ink of whatever it sits on. */
export function Mark({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={className} focusable="false" viewBox={RING_VIEWBOX}>
      <path d={RING_PATH} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}
