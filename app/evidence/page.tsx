import Link from "next/link";
import { loadEvidenceFeed } from "@/lib/content";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Evidence · Coconut Labs",
  description: "What the lab measured, on rented hardware, including the parts that failed.",
  path: "/evidence",
});

/* No filter nav. It was five tabs over three empty arrays, and two of the
   tabs were the destination of a permanent redirect, so /papers and
   /podcasts were cached dead ends. When the first paper exists it is an
   evidence entry carrying type: paper, listed inline here. */
const EMPTY_COPY = "No entries yet. The first one lands when a bench says something worth reporting.";

export default async function EvidencePage() {
  const feed = await loadEvidenceFeed();

  return (
    <section className="content-band">
      <div className="content-inner">
        <h1 className="page-title">Evidence</h1>
        <p className="lede mt-6 max-w-[56ch]">
          Every entry is a lab record: a claim, the bench that tested it, and what survived. A
          failed result is evidence too, so it gets an entry like any other. Newest first.
        </p>
        <p className="mt-6 flex flex-wrap gap-x-7 gap-y-2">
          <Link className="link focus-ring" href="/evidence/benchmarks">
            KVWarden benchmarks page
          </Link>
          <a className="link focus-ring" href="/rss.xml">
            RSS
          </a>
        </p>

        {feed.length === 0 ? (
          <p className="mt-14 max-w-3xl text-lg leading-8 text-ink-1">{EMPTY_COPY}</p>
        ) : (
          <div className="mt-14 border-t border-rule">
            {feed.map((entry) => (
              <Link
                className="row-link focus-ring grid gap-x-10 gap-y-3 border-b border-rule py-8 md:grid-cols-[10rem_minmax(0,1fr)]"
                href={entry.href}
                key={`${entry.type}-${entry.slug}`}
              >
                <p className="font-mono text-[12px] leading-6 text-ink-2">
                  {entry.date}
                  <br />
                  {entry.type}
                </p>
                <div>
                  <h2 className="max-w-[30ch] text-[clamp(1.6rem,2.6vw,2.5rem)] leading-[1.1] tracking-[-0.028em]">{entry.title}</h2>
                  <p className="mt-3 max-w-[66ch] leading-7 text-ink-1">{entry.dek}</p>
                  {entry.authors.length > 0 ? (
                    <p className="mt-3 text-[14px] text-ink-2">{entry.authors.join(", ")}</p>
                  ) : null}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
