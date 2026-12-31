import Link from "next/link";
import { RingRender } from "@/components/brand/RingRender";
import { Scene } from "@/components/brand/Scene";
import { loadEvidenceFeed } from "@/lib/content";
import { getRepoSignals } from "@/lib/github";
import { HEADLINE } from "@/seeds/1/headline";

/* The counts come from the nightly signals snapshot, so the pixel gate pins
   them (data-nightly, tests/visual/visual.spec.ts). Dates are absolute. */
export async function HeroScene() {
  const [signals, feed] = await Promise.all([getRepoSignals(), loadEvidenceFeed()]);
  const latest = feed[0];

  return (
    <Scene
      className="scene-hero"
      ground="ink"
      labelledBy="hero-title"
      ring={<RingRender eager material="stone" />}
    >
      <div className="scene-copy">
        <h1 className="display" id="hero-title">
          {HEADLINE}
        </h1>
        <p className="lede mt-7 max-w-[36ch]">
          Coconut Labs builds tools for old data, shared GPUs and small machines. Each one comes
          with its insides showing: how it works, what we measured, and what failed.
        </p>
        <div className="mt-9 flex flex-wrap gap-3">
          <Link className="btn btn-solid focus-ring" data-cta="hero" href="/projects/ironwright/demo">
            Click through Ironwright
          </Link>
          {latest ? (
            <Link className="btn btn-line focus-ring" href={latest.href}>
              Read the latest result
            </Link>
          ) : null}
        </div>
      </div>
      <p className="regime hero-facts">
        {signals.commitsThisWeek === null ? null : (
          <span data-nightly="">{`${signals.commitsThisWeek} commits this week`}</span>
        )}
        <span data-nightly="">{`${signals.repos} repos tracked`}</span>
        {latest ? <span>latest result {latest.date}</span> : null}
      </p>
    </Scene>
  );
}
