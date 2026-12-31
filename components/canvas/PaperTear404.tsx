import Link from "next/link";
import { RingConstruction } from "@/components/brand/RingConstruction";

/* The mark with only its construction lines: the page that was not drawn. */
export function PaperTear404() {
  return (
    <div className="room ground ground-white">
      <div className="room-inner min-h-[72svh]">
        <div>
          <p className="font-mono text-[13px] text-ink-2">404</p>
          <h1 className="mt-4 page-title">This page was never written.</h1>
          <p className="lede mt-6 max-w-[42ch]">
            Nothing lives at this address. It may have moved, or it may never have existed.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link className="btn btn-solid focus-ring" href="/">
              Back home
            </Link>
            <Link className="btn btn-line focus-ring" href="/projects">
              See the projects
            </Link>
          </div>
        </div>
        <div aria-hidden="true" className="room-ring ring-unbuilt">
          <RingConstruction />
        </div>
      </div>
    </div>
  );
}
