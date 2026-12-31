/* "What you are looking at": the numbered steps so the
   mechanics of a sandbox are scannable without reading the deep sections. */
export default function Steps({ items }: { items: { label: string; text: string }[] }) {
  return (
    <div>
      <h2 className="text-2xl tracking-[-0.022em]">What you are looking at</h2>
      <ol className={`mt-5 grid gap-x-8 gap-y-6 ${items.length === 4 ? "md:grid-cols-2 xl:grid-cols-4" : "md:grid-cols-3"}`}>
        {items.map((s, i) => (
          <li key={s.label} className="border-t border-rule pt-4">
            <p className="font-medium text-ink-0">
              <span className="mr-2 font-mono text-[13px] font-normal text-ink-2">{i + 1}</span>
              {s.label}
            </p>
            <p className="mt-2 text-[15px] leading-6 text-ink-1">{s.text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
