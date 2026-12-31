import Link from "next/link";
import { RingSpecimen } from "@/components/brand/RingSpecimen";
import { Scene } from "@/components/brand/Scene";
import { Specs } from "@/components/brand/Specs";
import { STATE } from "@/lib/estate";
import { IRONWRIGHT_APP } from "@/lib/seed";

export function IronwrightScene() {
  return (
    <Scene className="scene-red" ground="red" labelledBy="ironwright-title" ring={<RingSpecimen />}>
      <h2 className="scene-word loud" id="ironwright-title">
        Ironwright
      </h2>
      <div className="scene-copy">
        <p className="scene-title">Old files go in. A decision you can audit comes out.</p>
        <p className="lede mt-5 max-w-[42ch]">
          Mainframe files, aging databases and CSV drops, taken to the point where an AI agent can
          make a business decision on them. Policy can refuse it, and every action it takes is
          logged.
        </p>
        <Specs
          className="mt-7 max-w-[30rem]"
          items={[
            { label: "state", value: STATE.ironwright },
            { label: "try it on", value: "five made-up companies" },
            { label: "needs", value: "a browser, or git and uv. No API key" },
          ]}
        />
        <div className="mt-7 flex flex-wrap gap-3">
          {IRONWRIGHT_APP ? (
            <a className="btn btn-solid focus-ring" href={IRONWRIGHT_APP}>
              Open the live demo
            </a>
          ) : (
            <Link className="btn btn-solid focus-ring" href="/projects/ironwright/demo">
              Click through a recorded run
            </Link>
          )}
          <Link className="btn btn-line focus-ring" href="/projects/ironwright">
            How it works
          </Link>
        </div>
      </div>
    </Scene>
  );
}
