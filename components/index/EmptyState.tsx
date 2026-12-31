
export function EmptyState({ href = "https://github.com/coconut-labs" }: { href?: string }) {
  return (
    <div className="border-t border-rule py-8 text-ink-1">
      <a className="focus-ring inline-flex items-center gap-2 rounded-sm hover:text-accent" href={href}>
        Nothing here yet. The GitHub org has what is in progress.
      </a>
    </div>
  );
}
