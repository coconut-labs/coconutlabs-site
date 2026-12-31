import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import Disclosure from "@/components/demos/Disclosure";
import Steps from "@/components/demos/Steps";
import Demo from "./Demo";

export const metadata = buildMetadata({
  title: "Columnar scan / bytes-read guardrail · Coconut Labs",
  description:
    "A two-column query that scans the whole table returns the right rows, so correctness passes a 44.7x over-read. This counts the bytes, not the rows.",
  path: "/projects/columnar-scan-bytes-guardrail",
});

// same Parquet file / same query, read two ways — measured by the Python harness.
const ROWS = [
  { check: "Bytes-read guardrail", full: "FLAGGED", proj: "passes", verdict: "catches it", tone: "good" },
  { check: "Result-correctness check", full: "right rows", proj: "right rows", verdict: "misses it", tone: "bad" },
  { check: "Bytes physically read", full: "8.6 MB", proj: "192 KB", verdict: "44.7x more", tone: "bad", num: true },
] as const;

export default function ColumnarScanPage() {
  return (
    <section className="content-band">
      <div className="content-inner max-w-4xl">
        <p className="font-mono text-xs text-ink-2">gallery unit · data core</p>
        <h1 className="mt-5 page-title">
          Columnar scan / bytes-read guardrail
        </h1>

        {/* hook */}
        <p className="mt-6 max-w-2xl text-xl leading-9 text-ink-1">
          The query returns exactly the right rows. To get two columns it quietly read the whole table, and every
          check that watches correctness stays green.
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
                text: "A 200,000-row, 12-column table with a fixed byte width per column, modeled deterministically in your browser.",
              },
              {
                label: "check runs",
                text: "Your query and layout decide which column chunks get read. The guardrail compares bytes touched to what the projection needs; a correctness check watches the rows.",
              },
              {
                label: "verdict out",
                text: "The meter shows bytes read, and the banner says whether the read stayed inside budget.",
              },
            ]}
          />
        </div>

        {/* go deeper */}
        <div className="mt-14 border-t border-rule">
          <h2 className="sr-only">Go deeper</h2>

          <Disclosure summary="Watch the walkthrough (45 s, silent)">
            <video className="w-full rounded-sm" controls preload="none" src="/walkthroughs/columnar-scan-walkthrough.webm" />
            <p className="mt-2 font-mono text-[12px] text-ink-2">The same query reading 2 columns or all 12 · recorded from this page, unedited.</p>
          </Disclosure>

          <Disclosure summary="The measured result: 44.7x over-read" defaultOpenDesktop>
            <p className="max-w-2xl font-mono text-lg leading-relaxed text-ink-0">
              The query returns the <span className="text-accent">right rows</span>. It just read the whole table to get
              two columns, and nothing that checks correctness can see it.
            </p>
            <div className="mt-6 rounded-lg border border-rule bg-bg-1/60 p-5 md:p-7">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <h3 className="text-2xl text-ink-0">Same file, one query, read two ways</h3>
                <p className="font-mono text-xs text-ink-2">200k rows · 2 of 12 columns · guardrail integer-exact</p>
              </div>
              <div aria-label="Scrolls sideways on a small screen" className="focus-ring mt-6 overflow-x-auto" role="group" tabIndex={0}>
                <table className="w-full min-w-[34rem] border-collapse font-mono text-sm">
                  <thead>
                    <tr className="border-b border-rule text-left text-xs text-ink-2">
                      <th className="py-2 font-normal">Check</th>
                      <th className="py-2 font-normal">Full scan</th>
                      <th className="py-2 font-normal">Projected</th>
                      <th className="py-2 font-normal">
                        <span className="sr-only">Verdict</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {ROWS.map((r) => (
                      <tr key={r.check} className="border-b border-rule/60">
                        <td className="py-3 text-ink-1">{r.check}</td>
                        <td className={`py-3 ${r.tone === "good" ? "text-danger" : "text-ink-0"}`}>{r.full}</td>
                        <td className={`py-3 ${r.tone === "good" ? "text-success" : "text-ink-1"}`}>{r.proj}</td>
                        <td className="py-3">
                          <span className={`inline-flex items-center gap-1 ${r.tone === "good" ? "text-success" : "text-danger"}`}>
                            {r.tone === "good" ? <span aria-hidden="true">✓</span> : <span aria-hidden="true">✕</span>}
                            {r.verdict}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-5 font-mono text-xs leading-6 text-ink-2">
                Both reads return the identical <span className="text-ink-1">18 groups</span>. The full scan pulled{" "}
                <span className="text-ink-1">8.6 MB</span> through the reader to do it; the projected read pulled{" "}
                <span className="text-ink-1">192 KB</span>, <span className="text-ink-1">44.7x</span> less, measured on
                a real Parquet file. Against a row-oriented CSV of the same data it is <span className="text-ink-1">460x</span>.
              </p>
            </div>
          </Disclosure>

          <Disclosure summary="Where the problem statement comes from">
            <div className="border-l-2 border-ink-0/50 pl-5">
              <p className="text-lg italic leading-8 text-ink-1">
                &ldquo;A columnar database &hellip; allows having many columns in a table just in case, but to not pay the
                cost for unused columns on read query execution time (a traditional OLTP database reads all of the data
                during queries as the data is stored in rows and not columns).&rdquo;
              </p>
              <p className="mt-2 font-mono text-xs text-ink-2">
                ClickHouse documentation · &ldquo;What is a columnar database?&rdquo; · updated 2026-05-22
              </p>
            </div>
          </Disclosure>

          <Disclosure summary="The full mechanism: why the usual check fails">
            <ul className="max-w-2xl space-y-4 text-lg leading-8 text-ink-1">
              <li className="border-l-2 border-rule pl-5">
                <b>Correctness checks watch the output.</b> &ldquo;Did the query return the right rows?&rdquo; is true whether
                the engine read two columns or all twelve. The waste is entirely on the <em>read</em> side, where the result
                never looks.
              </li>
              <li className="border-l-2 border-rule pl-5">
                <b>The cost is invisible until it scales.</b> On a laptop file it is a warm-cache blip; on a wide table in
                object storage it is the bill and the latency. A row layout (or a columnar file read without projection
                pushdown) reads every column to answer a two-column question.
              </li>
            </ul>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-ink-1">
              The guardrail ignores the rows and asserts a property of the <em>read</em>: the bytes touched must be within
              tolerance of what the projection needs. It flags the scan that a correctness check waves through.
            </p>
            <pre className="focus-ring mt-8 overflow-x-auto rounded-lg border border-rule bg-bg-2/50 p-6 font-mono text-xs leading-6 text-ink-1" tabIndex={0}>
{`query: SELECT country, device ...   (2 of 12 columns)

row layout          : read every column   →  88.5 MB   ✗  (460x)
columnar, full read : read every chunk    →   8.6 MB   ✗  ( 45x)
columnar, projected : read 2 column chunks →   192 KB  ✓

guardrail: flag when bytes_read > tolerance x projection_budget`}
            </pre>
          </Disclosure>

          <Disclosure summary="Evidence + how to reproduce">
            <p className="max-w-2xl font-mono text-xs leading-6 text-ink-2">
              A real off-the-shelf control. The harness writes a real Parquet file and a real CSV, then counts
              the bytes physically pulled through the reader (pre-buffering off) for the same query three ways. The
              instrumented projected read (192 KB) is cross-checked against the file&rsquo;s own column-chunk metadata
              (130 KB floor), so the number is I/O, not buffer coalescing. Synthetic table (read-amplification needs a
              controlled row width); stated on the page, not hidden.
            </p>
            <pre className="focus-ring mt-5 overflow-x-auto rounded-lg border border-rule bg-bg-2/50 p-5 font-mono text-sm text-ink-1" tabIndex={0}>
{`make setup && make test && make run   # $0, laptop, no GPU, no network`}
            </pre>
          </Disclosure>

          <Disclosure summary="Honest gaps">
            <p className="max-w-2xl text-base leading-7 text-ink-1">
              The dataset is synthetic and deterministic (<span className="font-mono text-sm">seed=7</span>): showing
              read amplification needs a controlled row width, so the numbers are on a designed table, but the failure mode is
              real and cited. The <span className="text-ink-1">44.7x</span> is projection isolated (same file, same
              compression on both sides) and reflects projecting two low-cardinality dict-encoded columns; project a fat
              string column like <span className="font-mono text-sm">url</span> and the ratio shrinks. The{" "}
              <span className="text-ink-1">460x</span> CSV figure additionally includes compression, so it is a second axis,
              not a like-for-like projection number. The guardrail covers <em>projection</em> (columns read); predicate
              pushdown / row-group skipping is a second mechanism with its own failure modes and is deliberately out of scope.
              The live browser demo uses the integer read model; the real compression and encoding effects live only in
              the measured Parquet numbers, never in the model, so Python and the TypeScript port agree to the byte.
            </p>
          </Disclosure>
        </div>

        {/* footer */}
        <div className="mt-14 flex flex-wrap gap-6 border-t border-rule pt-8">
          <a
            className="focus-ring rounded-sm font-mono text-sm text-ink-1 underline decoration-1 underline-offset-2 hover:text-accent"
            href="https://github.com/coconut-labs/columnar-scan-bytes-guardrail"
          >
            source: github.com/coconut-labs/columnar-scan-bytes-guardrail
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
