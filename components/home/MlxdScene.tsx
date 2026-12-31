import Link from "next/link";
import { RingRender } from "@/components/brand/RingRender";
import { Scene } from "@/components/brand/Scene";
import { Specs } from "@/components/brand/Specs";
import { MLXD } from "@/lib/claims";
import { STATE } from "@/lib/estate";

export function MlxdScene() {
  return (
    <Scene ground="copper" labelledBy="mlxd-title" ring={<RingRender material="copper" />}>
      <div className="scene-copy">
        <h2 className="scene-title" id="mlxd-title">
          mlxd decides whose turn it is on a Mac.
        </h2>
        <p className="reading mt-9 text-[clamp(5rem,11vw,10.5rem)]">
          {MLXD.through}
          <span className="ml-[0.35em] text-[0.26em] tracking-[-0.02em] text-ink-1">seconds</span>
        </p>
        <p className="lede mt-5 max-w-[42ch]">
          That is a light user&rsquo;s median request on a busy Mac, sent through mlxd. Sent direct, it
          took {MLXD.direct} seconds. The heavy user paid for part of the difference by waiting longer.
        </p>
        <Specs
          className="mt-7 max-w-[30rem]"
          items={[
            { label: "state", value: STATE.mlxd },
            { label: "measured on", value: MLXD.regime },
            { label: "sample", value: MLXD.sample },
          ]}
        />
        <div className="mt-7 flex flex-wrap gap-3">
          <Link className="btn btn-solid focus-ring" href="/evidence/one-noisy-tenant-on-a-mac">
            Read the measurement
          </Link>
          <Link className="btn btn-line focus-ring" href="/projects/mlxd">
            About mlxd
          </Link>
        </div>
      </div>
    </Scene>
  );
}
