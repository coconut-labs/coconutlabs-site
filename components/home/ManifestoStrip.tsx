import { SplitText } from "@/components/primitives/SplitText";
import { ThinRule } from "@/components/primitives/ThinRule";

export function ManifestoStrip() {
  return (
    <section className="content-band">
      <div className="content-inner">
        <ThinRule className="mb-16" />
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,30rem)]">
          <div className="max-w-[var(--measure)] space-y-6 text-[clamp(1.05rem,1.4vw,1.3rem)] leading-[1.6] text-ink-0">
            <p>
              <SplitText text="Coconut Labs works on the shared layer of inference: scheduling, fairness, cache pressure, and the measurements that keep claims honest." />
            </p>
            <p className="text-ink-1">
              <SplitText text="The lab is small by design. Fewer abstractions between the benchmark, the note, and the code." />
            </p>
          </div>
          <figure>
          <blockquote className="border-l-2 border-ink-0 pl-6 text-[clamp(1.5rem,2.6vw,2.3rem)] font-semibold leading-[1.15] tracking-[-0.02em] text-ink-0">
            At p99, a quiet tenant waits 52.4 ms for its first token alone, 81.5 ms in a flood, and 61.5 ms in the same flood with a per-tenant limit.
          </blockquote>
          <figcaption className="mt-4 pl-6 font-mono text-[11px] leading-5 text-ink-2">
            1× A100 · Llama-3.1-8B · vLLM 0.19.1 · 300 s, first 10 s left out · one run per arm · n=310 to 311
          </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
