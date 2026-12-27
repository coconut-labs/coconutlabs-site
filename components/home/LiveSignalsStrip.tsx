import { getRepoSignals } from "@/lib/github";
import { loadEvidenceFeed } from "@/lib/content";

const KVWARDEN_BANNER = "kvwarden gate 2 · quiet p99 1.17× of solo, 1.56× on fifo · 1× a100";

function relativeDate(date: string): string {
  const diffMs = Date.now() - new Date(date).getTime();
  const days = Math.max(0, Math.round(diffMs / 86_400_000));
  if (days === 0) return "today";
  if (days === 1) return "1 day ago";
  if (days < 7) return `${days} days ago`;
  const weeks = Math.round(days / 7);
  return weeks === 1 ? "1 week ago" : `${weeks} weeks ago`;
}

export async function LiveSignalsStrip() {
  const [signals, feed] = await Promise.all([getRepoSignals(), loadEvidenceFeed()]);
  const latest = feed[0];
  const latestResult = latest ? `latest result · ${latest.date} (${relativeDate(latest.date)})` : "";

  // Order matters: lead with credibility-heaviest signals.
  const items = [
    latestResult,
    signals.commitsThisWeek === null ? "" : `${signals.commitsThisWeek} commits this week`,
    KVWARDEN_BANNER,
    `${signals.repos} repos tracked`,
    `${signals.openIssues} rfc open`,
    signals.updatedLabel,
  ].filter(Boolean);

  return (
    <section className="px-[var(--space-page-x)] pb-12">
      <div className="content-inner flex flex-wrap gap-x-5 gap-y-2 border-t border-rule pt-5 font-mono text-[0.72rem] uppercase text-ink-2">
        {items.map((item) => (
          <span key={item}>{item}</span>
        ))}
      </div>
    </section>
  );
}
