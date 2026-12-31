import { EmptyState } from "@/components/index/EmptyState";
import { IndexCard } from "@/components/index/IndexCard";
import type { ListEntry, WorkEntry } from "@/lib/content";

export function IndexPageTemplate({
  title,
  subtitle,
  entries,
}: {
  title: string;
  subtitle: string;
  entries: Array<ListEntry | WorkEntry>;
}) {
  return (
    <section className="content-band">
      <div className="content-inner">
        <h1 className="page-title">{title}</h1>
        <p className="mt-7 max-w-2xl font-mono text-sm leading-7 text-ink-1">{subtitle}</p>
        <div className="mt-14 grid gap-5">
          {entries.length > 0 ? entries.map((entry) => <IndexCard entry={entry} key={"name" in entry ? entry.name : entry.title} />) : <EmptyState />}
        </div>
      </div>
    </section>
  );
}
