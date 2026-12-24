import { getRepoSignals } from "@/lib/github";
import { loadEvidenceFeed } from "@/lib/content";

const NIGHTLY = /^\d+ (commits this week|repos tracked)$/;

// Direction A signals strip: full width, directly under the header. Facts
// about the lab, separated by middle dots, everything mono and quiet. Dates
// are absolute: relative dates rot visual baselines daily and carry less
// information. The separator renders between items only, never before the
// first one.
export async function StatusStrip() {
  const [signals, feed] = await Promise.all([getRepoSignals(), loadEvidenceFeed()]);
  const latest = feed[0];

  const items = [
    signals.commitsThisWeek === null ? "" : `${signals.commitsThisWeek} commits this week`,
    `${signals.repos} repos tracked`,
    latest ? `latest result ${latest.date}` : "",
    "kvwarden v0.1.6 on pypi",
  ].filter(Boolean);

  return (
    <div className="border-b border-[var(--hair)] px-[var(--space-page-x)] py-3">
      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[10.5px] uppercase tracking-[0.1em] text-ink-2">
        {items.map((item, i) => (
          <span key={item}>
            {i === 0 ? null : (
              <span aria-hidden="true" className="mr-4 text-ink-2/60">
                ·
              </span>
            )}
            {/* data-nightly: the count comes from the nightly signals snapshot, so
                the pixel gate pins it (tests/visual/visual.spec.ts). */}
            <span data-nightly={NIGHTLY.test(item) ? "" : undefined}>{item}</span>
          </span>
        ))}
      </p>
    </div>
  );
}
