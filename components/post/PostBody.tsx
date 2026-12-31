import { Markdown } from "@/lib/markdown";

export function PostBody({ content }: { content: string }) {
  return (
    <div className="post-shell post-main">
      <article className="post-body">
        <Markdown content={content} />
      </article>
      <aside className="post-marginalia no-print hidden lg:block">
        <p>Lab record. The numbers on this page are ours unless a line says otherwise.</p>
      </aside>
    </div>
  );
}
