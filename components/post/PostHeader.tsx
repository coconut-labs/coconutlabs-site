import type { Post } from "@/lib/content";

export function PostHeader({ post }: { post: Post }) {
  return (
    <header className="post-shell post-head">
      <div className="max-w-[var(--measure)]">
        <p className="font-mono text-xs text-ink-2">
          {post.date} · {post.type} · {post.readingTime}
        </p>
        <h1 className="mt-5 page-title">
          {post.title}
        </h1>
        <p className="lede mt-6">{post.dek}</p>
        <p className="mt-8 font-mono text-xs text-ink-2">By {post.authors.join(", ")}</p>
      </div>
    </header>
  );
}
