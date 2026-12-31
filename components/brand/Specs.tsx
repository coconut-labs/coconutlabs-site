/** Specimen card data: plain label and value pairs. State words come from
    lib/estate.ts so a project cannot be paused in one place and live in
    another. */
export function Specs({ items, className = "" }: { items: { label: string; value: string }[]; className?: string }) {
  return (
    <dl className={`specs ${className}`.trim()}>
      {items.map((i) => (
        <div key={i.label}>
          <dt>{i.label}</dt>
          <dd>{i.value}</dd>
        </div>
      ))}
    </dl>
  );
}
