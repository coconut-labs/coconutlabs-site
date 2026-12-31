import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import Disclosure from "@/components/demos/Disclosure";
import Steps from "@/components/demos/Steps";
import Demo from "./Demo";

export const metadata = buildMetadata({
  title: "Schema-drift contract guardrail · Coconut Labs",
  description:
    "Silent schema drift keeps a column present and non-null, so standard checks pass while the number goes quietly wrong. A pinned data contract catches it.",
  path: "/projects/ingestion-data-contract",
});

// the six drifts, what they do downstream, and which check sees them.
const ROWS = [
  { drift: "Partial unit change", effect: "revenue reads $157,512 (true $299,354)", std: "misses", guard: "catches", note: "cents read as dollars, still in range" },
  { drift: "Precision truncation", effect: "sum drifts; values suspiciously round", std: "misses", guard: "catches", note: "floored to whole dollars" },
  { drift: "New enum value", effect: "a currency bucket nobody handles", std: "misses", guard: "catches", note: "unannounced CAD" },
  { drift: "Boolean re-encoding", effect: "refund count silently drops to 0", std: "misses", guard: "catches", note: "'true' re-encoded as 'TRUE', '1', or 'yes'" },
  { drift: "Type widening", effect: "the revenue sum can't run", std: "misses", guard: "catches", note: "int widened to text, coerced past" },
  { drift: "Out-of-range scale", effect: "values blow past the max", std: "catches", guard: "catches", note: "the one loud drift" },
] as const;

export default function IngestionDataContractPage() {
  return (
    <section className="content-band">
      <div className="content-inner max-w-4xl">
        <p className="font-mono text-xs text-ink-2">gallery unit · data core</p>
        <h1 className="mt-5 page-title">Schema-drift contract guardrail</h1>

        {/* hook */}
        <p className="mt-6 max-w-2xl text-xl leading-9 text-ink-1">
          The dashboard says revenue fell by half. It did not: an upstream feed switched cents to dollars, and every
          check on the pipeline still passes.
        </p>

        {/* scenario sandbox */}
        <div className="mt-10">
          <Demo />
        </div>

        {/* what you are looking at */}
        <div className="mt-12">
          <Steps
            items={[
              {
                label: "data in",
                text: "A synthetic ELT landing table of payment rows loads in your browser. The drift you pick is injected into a copy of it.",
              },
              {
                label: "check runs",
                text: "The contract checks value domains, a magnitude band, and a precision signature. The standard schema / null / row-count check runs beside it.",
              },
              {
                label: "verdict out",
                text: "Both verdicts land side by side, plus the number the downstream report would emit.",
              },
            ]}
          />
        </div>

        {/* go deeper */}
        <div className="mt-14 border-t border-rule">
          <h2 className="sr-only">Go deeper</h2>

          <Disclosure summary="Watch the walkthrough (45 s, silent)">
            <video className="w-full rounded-sm" controls preload="none" src="/walkthroughs/ingestion-contract-walkthrough.webm" />
            <p className="mt-2 font-mono text-[12px] text-ink-2">Silent drifts at the door, caught before the warehouse · recorded from this page, unedited.</p>
          </Disclosure>

          <Disclosure summary="The measured result: 6/6 vs 1/6" defaultOpenDesktop>
            <p className="max-w-2xl font-mono text-lg leading-relaxed text-ink-0">
              The drift keeps the column present and <span className="text-accent">non-null</span>. So the schema check
              passes, the null check passes, the row-count check passes, and the number goes quietly wrong.
            </p>
            <div className="mt-6 rounded-lg border border-rule bg-bg-1/60 p-5 md:p-7">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <h3 className="text-2xl text-ink-0">Six drifts, one landing table</h3>
                <p className="font-mono text-xs text-ink-2">guardrail 6/6 · standard check 1/6 · ~0.1 ms/check</p>
              </div>
              <div aria-label="Scrolls sideways on a small screen" className="focus-ring mt-6 overflow-x-auto" role="group" tabIndex={0}>
                <table className="w-full min-w-[38rem] border-collapse font-mono text-sm">
                  <thead>
                    <tr className="border-b border-rule text-left text-xs text-ink-2">
                      <th className="py-2 font-normal">Drift</th>
                      <th className="py-2 font-normal">What it does downstream</th>
                      <th className="py-2 font-normal">Std check</th>
                      <th className="py-2 font-normal">Contract</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ROWS.map((r) => (
                      <tr key={r.drift} className="border-b border-rule/60">
                        <td className="py-3 text-ink-1">
                          {r.drift}
                          <span className="block text-[0.68rem] text-ink-2">{r.note}</span>
                        </td>
                        <td className="py-3 text-ink-2">{r.effect}</td>
                        <td className="py-3">
                          <span className={`inline-flex items-center gap-1 ${r.std === "catches" ? "text-success" : "text-danger"}`}>
                            {r.std === "catches" ? <span aria-hidden="true">✓</span> : <span aria-hidden="true">✕</span>}
                            {r.std}
                          </span>
                        </td>
                        <td className="py-3">
                          <span className="inline-flex items-center gap-1 text-success">
                            <span aria-hidden="true">✓</span>
                            {r.guard}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-5 font-mono text-xs leading-6 text-ink-2">
                The standard check catches exactly one drift, the only one whose values leave the observed range. Every
                other drift keeps each value individually valid and corrupts the aggregate. The unit-scale one makes the
                revenue report read <span className="text-ink-1">$157,512</span> against a true{" "}
                <span className="text-ink-1">$299,354</span>: no error, no null, quoted in the meeting.
              </p>
            </div>
          </Disclosure>

          <Disclosure summary="Where the problem statement comes from">
            <div className="border-l-2 border-ink-0/50 pl-5">
              <p className="text-lg italic leading-8 text-ink-1">
                &ldquo;A crashed pipeline gets fixed. A lying one gets quoted in a board meeting.&rdquo;
              </p>
              <p className="mt-2 font-mono text-xs text-ink-2">
                dlt (dlthub) engineering blog · &ldquo;Schema evolution in data pipelines&rdquo; · Aman Gupta · 2026-06-05
              </p>
            </div>
          </Disclosure>

          <Disclosure summary="The full mechanism: why the usual gate fails">
            <ul className="max-w-2xl space-y-4 text-lg leading-8 text-ink-1">
              <li className="border-l-2 border-rule pl-5">
                <b>A schema check reads the shape.</b> Column present, dtype unchanged, non-null, row count identical, values
                inside the observed range. Every silent drift preserves all five. The inferred schema signs off.
              </li>
              <li className="border-l-2 border-rule pl-5">
                <b>The corruption is in meaning, not shape.</b> A currency that split into two spellings, a boolean that grew
                a third encoding, a cents column that started shipping dollars, each value still looks valid. Only the
                aggregate is wrong.
              </li>
            </ul>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-ink-1">
              The contract pins <em>meaning</em>: the declared dtype, the allowed value domain of each categorical column, a
              magnitude band for the money column, and a ceiling on how &ldquo;round&rdquo; those values may be. A drift that
              survives shape checks still has to survive the domain, the band, and the precision signature, and these don&rsquo;t.
            </p>
            <pre className="focus-ring mt-8 overflow-x-auto rounded-lg border border-rule bg-bg-2/50 p-6 font-mono text-xs leading-6 text-ink-1" tabIndex={0}>
{`standard check : present? non-null? same dtype? in [min,max]? same rowcount?   → all pass
contract       : currency ∈ {USD,EUR,GBP}?  amount mean within ±20%?  ≤10% whole-dollar?
                 → new "CAD", or a mean off by 47%, or 30% suddenly round → FLAGGED`}
            </pre>
          </Disclosure>

          <Disclosure summary="Evidence + how to reproduce">
            <p className="max-w-2xl font-mono text-xs leading-6 text-ink-2">
              One landing table, six drifts, scored by the contract guardrail and by a real off-the-shelf control
              (pandera&rsquo;s inferred schema at defaults, plus explicit row-count and null-ratio checks). The control is not a
              strawman: it catches the one drift that leaves the observed range, and only that one. The rest it waves through,
              and the downstream number moves. Synthetic data (drift needs controlled before/after); stated, not hidden.
            </p>
            <pre className="focus-ring mt-5 overflow-x-auto rounded-lg border border-rule bg-bg-2/50 p-5 font-mono text-sm text-ink-1" tabIndex={0}>
{`make setup && make test && make run   # $0, laptop, no GPU, no network`}
            </pre>
          </Disclosure>

          <Disclosure summary="Honest gaps">
            <p className="max-w-2xl text-base leading-7 text-ink-1">
              The contract&rsquo;s categorical domains are declared, so a genuinely new-but-legitimate category reads as a drift
              until the contract is updated; that friction is the point, but it is friction. The magnitude and precision bands
              are fitted from a golden sample and tuned for this table; production needs per-column tuning. And the hardest
              drift class is out of reach of any per-column contract: a <em>cross-field</em> one, say, amounts that stop being
              normalized to a common currency while every column stays in its own domain, corrupts the sum with no new value
              anywhere, and needs a reconciliation total, not a schema. That is the next guardrail, not this one.
            </p>
          </Disclosure>
        </div>

        {/* footer */}
        <div className="mt-14 flex flex-wrap gap-6 border-t border-rule pt-8">
          <a
            className="focus-ring rounded-sm font-mono text-sm text-ink-1 underline decoration-1 underline-offset-2 hover:text-accent"
            href="https://github.com/coconut-labs/ingestion-data-contract-guardrail"
          >
            source: github.com/coconut-labs/ingestion-data-contract-guardrail
          </a>
          <Link className="focus-ring inline-flex items-center gap-2 rounded-sm font-mono text-sm text-accent" href="/projects/gallery">
            Back to the gallery
          </Link>
          <Link className="focus-ring rounded-sm font-mono text-sm text-ink-1 hover:text-accent" href="/projects">
            All projects
          </Link>
        </div>
      </div>
    </section>
  );
}
