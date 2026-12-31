import { buildMetadata } from "@/lib/seo";
import { CopyCommand } from "./CopyCommand";

export const metadata = buildMetadata({
  title: "Benchmarks · Coconut Labs",
  description:
    "The lab's public proof page. Every number carries its hardware, sample count, and methodology, and links to the raw artifact that produced it.",
  path: "/evidence/benchmarks",
});

// Every figure on this page comes from committed artifacts in
// coconut-labs/kvwarden. Regime of the vLLM runs (the SGLang block carries its own): 1x A100 SXM4, Llama-3.1-8B-Instruct,
// vLLM 0.19.1, 300 s sustained, flooder 32 RPS + quiet tenant 1 RPS.
// Every percentile here leaves out the first 10 s of its run, the same rule for
// every arm. Until this correction only the gated arm was trimmed, which
// produced a 26x that the raw data does not support.
// The older queue-order pair (vLLM 0.8.5, 120 s) is in results/gate2_fairness_20260419:
// gate2f_arm5b is DRR with the limit, gate2f_arm6 is FIFO with the limit. Same rule, n=103.
const REGIME = "1× A100 SXM4 · Llama-3.1-8B · vLLM 0.19.1 · 300 s · flooder 32 RPS / quiet 1 RPS · run 19 April 2026, before the rename from InferGrid";

const STATS = [
  { label: "quiet tenant p99, kvwarden", value: "61.5", unit: "ms", note: "1.17× of solo · n=311", tone: "good" },
  { label: "quiet tenant p99, FIFO", value: "81.5", unit: "ms", note: "1.56× of solo · n=311", tone: "plain" },
  { label: "quiet tenant p99, solo", value: "52.4", unit: "ms", note: "no flooder · n=310", tone: "plain" },
  { label: "FIFO vs kvwarden p99", value: "1.3×", unit: "", note: "81.5 ms against 61.5 ms", tone: "plain" },
] as const;

// CSS bar chart: the quiet tenant's median and p99 in each arm.
const SCALE_MAX = 100; // ms, x-axis ceiling
const BARS = [
  { label: "p50 · solo", ms: 34.4, cls: "bg-ink-2" },
  { label: "p50 · kvwarden", ms: 37.3, cls: "bg-accent" },
  { label: "p50 · FIFO", ms: 58.3, cls: "bg-danger/60" },
  { label: "p99 · solo", ms: 52.4, cls: "bg-ink-2" },
  { label: "p99 · kvwarden", ms: 61.5, cls: "bg-accent" },
  { label: "p99 · FIFO", ms: 81.5, cls: "bg-danger/60" },
] as const;

export default function BenchmarksPage() {
  return (
    <section className="content-band">
      <div className="content-inner">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs uppercase text-ink-2">the proof page</p>
            <h1 className="mt-5 text-[clamp(30px,4vw,46px)] leading-[1.05] tracking-[-0.03em]">Benchmarks</h1>
          </div>
          <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-ink-2">
            <span aria-hidden="true" className="text-success">●</span> published from committed artifacts · kvwarden v0.1.6
          </p>
        </div>

        <p className="mt-6 max-w-2xl text-base leading-7 text-ink-1">
          This is the lab&rsquo;s proof page: every KVWarden result we cite in public lives here, and a
          number without its hardware, sample count, and methodology is not a result. Every figure
          below carries all three and links to the raw artifact that produced it.
        </p>

        {/* stat grid */}
        <div className="mt-12 grid grid-cols-1 gap-px overflow-hidden rounded-sm border border-rule bg-rule sm:grid-cols-2 lg:grid-cols-4">
          {STATS.map((s) => (
            <div className="bg-bg-1 p-5" key={s.label}>
              <p className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-ink-2">{s.label}</p>
              <p className="mt-3 text-[clamp(1.7rem,2.4vw,2.1rem)] font-semibold tracking-[-0.03em] text-ink-0">
                {s.value}
                {s.unit ? <span className="ml-1 text-sm font-normal text-ink-2">{s.unit}</span> : null}
              </p>
              <p className={`mt-2 font-mono text-[11px] ${s.tone === "good" ? "text-success" : "text-ink-2"}`}>{s.note}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 font-mono text-[11px] text-ink-2">{REGIME}</p>

        {/* percentile bars */}
        <div className="mt-12 rounded-sm border border-rule bg-bg-1 p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-[22px] font-semibold tracking-[-0.03em]">Quiet-tenant TTFT under flood</h2>
            <p className="font-mono text-[11px] text-ink-2">p50 and p99 per arm · 300 s runs</p>
          </div>
          <div className="mt-6 space-y-4">
            {BARS.map((b) => (
              <div className="grid grid-cols-[9rem_1fr_4.5rem] items-center gap-3" key={b.label}>
                <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-ink-2">{b.label}</span>
                <div className="h-4 rounded-sm bg-bg-2">
                  <div
                    className={`h-4 rounded-sm ${b.cls}`}
                    style={{ width: `${Math.min(100, (b.ms / SCALE_MAX) * 100)}%` }}
                  />
                </div>
                <span className="text-right font-mono text-sm text-ink-0">{b.ms} ms</span>
              </div>
            ))}
          </div>
          <p className="mt-4 border-t border-[var(--hair)] pt-3 font-mono text-[11px] leading-5 text-ink-2">
            Every bar leaves out the first 10 s of its run. n=310 solo, n=311 KVWarden and FIFO. One run
            per arm, each on its own rented machine. The solo run had one warm-up request first, and
            one of its requests failed.
          </p>
        </div>

        {/* second engine: its own regime, never merged into the bars above */}
        <div className="mt-10 rounded-sm border border-rule bg-bg-1 p-6">
          <h2 className="text-[22px] font-semibold tracking-[-0.03em]">The same load on SGLang</h2>
          <p className="mt-4 max-w-3xl text-sm leading-6 text-ink-1">
            Through KVWarden, the quiet tenant&rsquo;s p99 time to first token was 287 ms with no limit
            and 69 ms with a limit of 10 requests a second per tenant, burst 10. That is about 4.1
            times, and a rough figure: with 311 requests, p99 is the fourth slowest one. The medians
            were 55.4 ms and 43.0 ms. The limit refused 68% of
            the flooder&rsquo;s requests. Both arms ran on one machine, one after the other. There is
            no quiet-only run on SGLang, so we cannot say how close 69 ms is to an idle engine. No
            config was saved with these runs, so we cannot say if the limited one also changed the
            queue. The
            settings differ from the vLLM runs, so do not compare the two engines.
          </p>
          <p className="mt-4 border-t border-[var(--hair)] pt-3 font-mono text-[11px] leading-5 text-ink-2">
            1× A100-SXM4 80GB · Llama-3.1-8B · SGLang 0.5.9 · 300 s · flooder 32 RPS / quiet 1 RPS ·
            n=311 per arm, first 10 s left out · one run per arm · 21 April 2026
          </p>
        </div>

        {/* correction: stays on the page, the old number was public for months */}
        <div className="mt-10 rounded-sm border border-danger/40 bg-bg-1 p-6">
          <h2 className="font-mono text-[11px] uppercase tracking-[0.14em] text-danger">correction, December 2026</h2>
          <div className="mt-4 max-w-3xl space-y-3 text-sm leading-6 text-ink-1">
            <p>
              This page used to say KVWarden cut the FIFO tail 26 times, from 1,585 ms to 61.5 ms. That
              comparison was wrong. It left the first 10 s out of the KVWarden run and kept them in the
              FIFO run. All seven of the quiet tenant&rsquo;s requests slower than 200 ms in the FIFO run
              came in the first 8 s, right after the engine started. The KVWarden run had the same
              start: five such requests, the slowest 5,818 ms. We read this as warm-up, but the engine
              logs were not kept, so that is an inference.
            </p>
            <p>
              With the same rule for both, p99 is 81.5 ms against 61.5 ms, about 1.3 times. With
              nothing left out it is 1,585 ms against 1,230 ms, also about 1.3 times. The solo figure
              moved from 53.9 ms to 52.4 ms for the same reason, so 1.14 times solo is now 1.17.
            </p>
          </div>
        </div>

        {/* honesty panel */}
        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-sm border border-danger/40 bg-bg-1 p-6">
            <h2 className="font-mono text-[11px] uppercase tracking-[0.14em] text-danger">what the vLLM runs do not show</h2>
            <ul className="mt-4 space-y-3 text-sm leading-6 text-ink-1">
              <li>Starvation. After the first 10 s, FIFO is slower for the quiet tenant but does not starve it: the longest wait for a first token was 87.9 ms. Our runbook set 2× of solo as the line below which there is no starvation to fix, and this run is at 1.56×. A separate run on 1× H100 with seven quiet tenants (Llama-3.1-8B, vLLM 0.19.1, 300 s, first 10 s left out) did not starve them either: its report gives a worst p99 of 59.0 ms on FIFO and 48.1 ms without a flooder.</li>
              <li>How much of the gap is the machine. This is one run per arm on separate machines, and two solo runs on two machines already gave a p99 of 52.4 and 57.8 ms. The second is shown only for that spread.</li>
              <li>What the queue order does. The KVWarden run had the per-tenant limit and also a fair queue (DRR) in place of FIFO. An older pair of runs kept the limit and changed only the queue: p99 was 73.4 ms with FIFO and 74.2 ms with DRR (1× A100, Llama-3.1-8B, vLLM 0.8.5, 120 s, first 10 s left out, n=103 each, one run per arm on separate machines, 19 April 2026). The medians were 38.4 ms with FIFO and 32.8 ms with DRR, so the queue may help a little. We credit the limit for most of the gain. We did not repeat that on vLLM 0.19.1.</li>
              <li>An earlier 120 s run on vLLM 0.8.5 measured 523× starvation. Its queue was still growing when the run ended, so we do not cite it.</li>
              <li>A cold start. In both arms the first seconds hold requests of 2 s and more, and KVWarden does not remove them.</li>
              <li>Flooder rejections are the mechanism working: 6,488 of 9,497 requests got a 429, by design.</li>
            </ul>
          </div>
          <div className="rounded-sm border border-rule bg-bg-1 p-6">
            <h2 className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-2">raw artifacts</h2>
            <ul className="mt-4 space-y-3 break-words font-mono text-[13px] leading-6 [overflow-wrap:anywhere]">
              <li>
                <a className="focus-ring text-accent underline decoration-1 underline-offset-2" href="https://github.com/coconut-labs/kvwarden/tree/main/results/gate2_preprint_v3">
                  results/gate2_preprint_v3/
                </a>
                <span className="ml-2 text-ink-2">FIFO and KVWarden arms, one row per request</span>
              </li>
              <li>
                <a className="focus-ring text-accent underline decoration-1 underline-offset-2" href="https://github.com/coconut-labs/kvwarden/tree/main/results/gate2_preprint_pod2_partial">
                  results/gate2_preprint_pod2_partial/
                </a>
                <span className="ml-2 text-ink-2">solo arm</span>
              </li>
              <li>
                <a className="focus-ring text-accent underline decoration-1 underline-offset-2" href="https://github.com/coconut-labs/kvwarden/tree/main/results/gate2_preprint_pod1_evidence">
                  results/gate2_preprint_pod1_evidence/
                </a>
                <span className="ml-2 text-ink-2">second solo run, for the spread between machines</span>
              </li>
              <li>
                <a className="focus-ring text-accent underline decoration-1 underline-offset-2" href="https://github.com/coconut-labs/kvwarden/tree/main/results/sglang_parity_20260421">
                  results/sglang_parity_20260421/
                </a>
                <span className="ml-2 text-ink-2">the SGLang runs. The solo folder there is the flooder alone, not a quiet baseline. The report prints 283 ms, from a different percentile rule</span>
              </li>
              <li>
                <a className="focus-ring text-accent underline decoration-1 underline-offset-2" href="https://github.com/coconut-labs/kvwarden/tree/main/results/gate2_fairness_20260419">
                  results/gate2_fairness_20260419/
                </a>
                <span className="ml-2 text-ink-2">the older pair on queue order, folders arm5b and arm6</span>
              </li>
              <li>
                <a className="focus-ring text-accent underline decoration-1 underline-offset-2" href="https://github.com/coconut-labs/kvwarden/tree/main/results/gate21_n8_20260421">
                  results/gate21_n8_20260421/
                </a>
                <span className="ml-2 text-ink-2">the H100 run</span>
              </li>
              <li>
                <a className="focus-ring text-accent underline decoration-1 underline-offset-2" href="https://github.com/coconut-labs/kvwarden/blob/main/results/CORRECTIONS.md">
                  results/CORRECTIONS.md
                </a>
                <span className="ml-2 text-ink-2">caveats C1 to C8. C8 is the correction above, C7 keeps the old table as it was</span>
              </li>
              <li>
                <a className="focus-ring text-accent underline decoration-1 underline-offset-2" href="https://github.com/coconut-labs/kvwarden/blob/main/docs/launch/gate2_fairness_runbook.md">
                  docs/launch/gate2_fairness_runbook.md
                </a>
                <span className="ml-2 text-ink-2">how to run it yourself</span>
              </li>
            </ul>
            <div className="mt-5">
              <CopyCommand command="pip install kvwarden==0.1.6" />
            </div>
          </div>
        </div>

        <p className="mt-10 max-w-2xl text-sm leading-6 text-ink-1">
          The bench we most want does not exist yet: yours. Run it against your own traffic and
          tell us where it breaks. That is worth more to this lab than a star.
        </p>
      </div>
    </section>
  );
}
