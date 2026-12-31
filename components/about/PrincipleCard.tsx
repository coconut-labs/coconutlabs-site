export function PrincipleCard({ title, body }: { title: string; body: string }) {
  return (
    <article className="border-t border-rule pt-6">
      <h3 className="text-[1.6rem] leading-tight tracking-[-0.022em]">{title}</h3>
      <p className="mt-3 leading-7 text-ink-1">{body}</p>
    </article>
  );
}
