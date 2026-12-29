import Link from "next/link";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "The gallery · Coconut Labs",
  description:
    "Every card is a thing that silently breaks in real data systems. Eight of the nine run in your browser: flip the failure on, watch the checks disagree.",
  path: "/projects/gallery",
});

/* The spine: one bottleneck class per row. Every class names a failure that
   HIDES in production, which is what earns a unit: the system keeps answering
   while the answer goes wrong. A unit must claim a new class or go deeper in an
   occupied one. Every class below is covered today.

   The `key` letters are the internal taxonomy and are deliberately not
   rendered: the class names are already unique, and a reader never types one.
   They stay in the data because the unit pages are ordered against them.

   A class I was proposed for latent diffusion and rejected. That unit teaches a
   mechanism nobody can run without the weights, not a failure that hides.
   Admitting it would have diluted what this list claims, so it sits above under
   its own card, where the different kind of claim is visible. */
const CLASSES: { key: string; name: string; cover: { label: string; href?: string } }[] = [
  { key: "A", name: "Silent data regressions / quality guardrails", cover: { label: "Silent data-regression guardrail", href: "/projects/silent-data-regression-guardrail" } },
  { key: "B", name: "Point-in-time & lineage correctness", cover: { label: "Point-in-time correctness guardrail", href: "/projects/point-in-time-correctness" } },
  { key: "C", name: "Throughput & caching", cover: { label: "Silent cache-miss guardrail", href: "/projects/silent-cache-miss" } },
  { key: "D", name: "Cost & token attribution", cover: { label: "Cost plane, in the atlas", href: "/projects/agentic-mlops#unit-U5" } },
  { key: "E", name: "Format & storage tradeoffs", cover: { label: "Columnar-scan bytes guardrail", href: "/projects/columnar-scan-bytes-guardrail" } },
  { key: "F", name: "Eval & replay", cover: { label: "Reasoning path, in the atlas", href: "/projects/agentic-mlops#unit-U7" } },
  { key: "G", name: "Ingestion & schema-drift", cover: { label: "Ingestion data-contract guardrail", href: "/projects/ingestion-data-contract" } },
  { key: "H", name: "Hot-path admission & latency", cover: { label: "Pre-trade risk gate", href: "/projects/risk-hotpath" } },
];

// Each shipped unit as a story card: a plain-language hook, one thing you can do
// in the live demo, the measured result with its regime, and the provenance line.
type UnitCard = {
  title: string;
  hook: string;
  action: string;
  numbers: React.ReactNode;
  meta: string;
  href: string;
  /* Absent only while a unit's repository is not yet public; the card then
     shows no Source link rather than a dead or misleading one. */
  source?: string;
  /* The action label; "Run the demo" unless the unit is not a live demo. */
  cta?: string;
  /* A unit that carries no measured result must say so, in a sentence a reader
     can read, not a chip. Set only on units where the honesty is needed. */
  caveat?: string;
  /* Where the demo actually executes. Every unit ran in the browser until
     CareScribe, which calls a model on Cloudflare's GPUs, so the chip stopped
     being a constant the moment it would have been a lie on one card. */
  runs?: string;
};
const UNIT_CARDS: UnitCard[] = [
  {
    title: "Silent data-regression guardrail",
    hook: "Data can go bad without a single error. The table still looks valid; the numbers are wrong.",
    action: "Flip a corruption on, watch the guardrail catch what the schema contract passes.",
    numbers: (
      <>
        <span className="font-mono">6/6 vs 1/6</span> silent corruptions caught on{" "}
        <span className="font-mono">lerobot/pusht</span> · zero false positives · 1.8 ms/check
      </>
    ),
    meta: "Physical Intelligence · data core",
    href: "/projects/silent-data-regression-guardrail",
    source: "https://github.com/coconut-labs/data-regression-guardrail",
  },
  {
    title: "Point-in-time correctness guardrail",
    hook: "A model can train on answers from the future. Offline accuracy rewards the leak.",
    action: "Toggle the leak on, watch the score jump to a number too good to trust.",
    numbers: (
      <>
        <span className="font-mono">0.999 leaked vs 0.771 correct</span> on the same 1200-row
        training set · guardrail ~0.1 ms
      </>
    ),
    meta: "feature stores · data core",
    href: "/projects/point-in-time-correctness",
    source: "https://github.com/coconut-labs/point-in-time-correctness-guardrail",
  },
  {
    title: "Silent cache-miss guardrail",
    hook: "A cache can pass every functional test and never hit once. Every request pays full price.",
    action: "Break the cache, watch cost climb while correctness stays green.",
    numbers: (
      <>
        <span className="font-mono">95% hit ratio working vs 0% broken</span> over 240 requests on
        12 hot prompts · 20× redundant compute
      </>
    ),
    meta: "prompt caching · throughput",
    href: "/projects/silent-cache-miss",
    source: "https://github.com/coconut-labs/silent-cache-miss-guardrail",
  },
  {
    title: "Columnar-scan bytes guardrail",
    hook: "A query can return the right rows while reading everything. Row checks stay green either way.",
    action: "Switch the scan mode, watch the byte counter disagree with the row counter.",
    numbers: (
      <>
        <span className="font-mono">44.7× the bytes</span> for the same correct answer, 200k rows,
        2 of 12 columns needed
      </>
    ),
    meta: "columnar formats · storage",
    href: "/projects/columnar-scan-bytes-guardrail",
    source: "https://github.com/coconut-labs/columnar-scan-bytes-guardrail",
  },
  {
    title: "Ingestion data-contract guardrail",
    hook: "A feed can change meaning without dropping a row. Revenue reads $157k when the truth is $299k.",
    action: "Drift the units mid-stream, watch the contract object while schema and null checks pass.",
    numbers: (
      <>
        contract <span className="font-mono">6/6</span> drifts caught vs schema/null checks{" "}
        <span className="font-mono">1/6</span> · zero errors, zero nulls in the bad data · ~0.1
        ms/check
      </>
    ),
    meta: "ELT · schema-drift",
    href: "/projects/ingestion-data-contract",
    source: "https://github.com/coconut-labs/ingestion-data-contract-guardrail",
  },
  {
    title: "Pre-trade risk gate",
    hook: "An order gets nanoseconds to be checked before the market moves. Too slow loses the trade; too lax loses the firm.",
    action: "Stream a fat-finger session through the real Rust crate, compiled to wasm, running in your browser.",
    numbers: (
      <>
        <span className="font-mono">37ns</span> full 7-check evaluation ·{" "}
        <span className="font-mono">23M evals/sec</span> native (Criterion, repo hardware) · 3.3KB
        wasm build
      </>
    ),
    meta: "electronic trading · execution core",
    href: "/projects/risk-hotpath",
    source: "https://github.com/ShreyPatel4/risk-hotpath-hft",
  },
  {
    title: "Latent diffusion mechanics",
    hook: "Denoising an image one pixel at a time is 786,432 numbers a thousand times over. The word latent is the trick that made it fit on a laptop.",
    action: "Drag the timestep, watch a field dissolve into noise and come back, then break the noise predictor by 5 percent.",
    numbers: (
      <>
        <span className="font-mono">48x fewer values</span> to denoise at f = 8, computed live from
        the repo&rsquo;s autoencoder config · schedule and shapes cited to file, no trained model on
        the page
      </>
    ),
    meta: "CompVis latent diffusion · mechanism unit, outside the bottleneck spine",
    href: "/projects/latent-diffusion",
    source: "https://github.com/ShreyPatel4/Latent-Diffusion-Artbench-OpenImage",
    caveat: "This unit shows the mechanism. It carries no measured result.",
  },
  {
    title: "CareScribe",
    hook: "A clinician talks for four minutes. The chart needs five headings, and every one of them has to be supported by something that was actually said.",
    action: "Feed it a thin transcript and see whether the note says not documented or quietly invents a diagnosis.",
    numbers: (
      <>
        A <span className="font-mono">real model</span> on Cloudflare&rsquo;s GPUs, called live from
        this page · synthetic transcripts, nothing stored, no evaluation claimed
      </>
    ),
    meta: "Applied AI · live inference on the free tier",
    runs: "live on cloudflare gpus",
    href: "/projects/carescribe",
    source: "https://github.com/ShreyPatel4/carescribe",
    caveat: "One model answering one transcript. No accuracy number, no hallucination rate, and not a medical device.",
  },
  {
    title: "Ironwright",
    hook: "A company that runs on mainframe files and CSV drops, taken to the point where an AI agent can make a business decision on it, safely.",
    action: "Watch the engine take mock businesses from legacy mess to a policy-gated agent decision, rendered from its own runs.",
    numbers: (
      <>
        <span className="font-mono">5 packs</span> with planted defects and ground truth ·
        write-audit-publish on Iceberg · hash-chained audit · $0, local, no keys
      </>
    ),
    meta: "Legacy modernization · one engine, five mock businesses",
    href: "/projects/ironwright",
    source: "https://github.com/ShreyPatel4/ironwright",
    caveat: "The films are the engine's own runs, and the demo verifies the run's hash-chained audit log in your browser. No pack executes end to end on this page yet.",
  },
];

export default function GalleryPage() {
  return (
    <section className="content-band">
      <div className="content-inner">
        <p className="font-mono text-xs uppercase text-ink-2">the gallery</p>
        <h1 className="mt-5 text-[clamp(3rem,9vw,7.5rem)] leading-[0.95]">Hall of demos</h1>
        <p className="mt-8 max-w-2xl text-xl leading-8 text-ink-0">
          Every card is a thing that silently breaks in real data systems. Eight of the
          nine run in your browser. CareScribe calls a model on Cloudflare&rsquo;s GPUs.
        </p>
        <p className="mt-4 max-w-2xl text-base leading-7 text-ink-1">
          One method at two scales: a deep case study (an agentic MLOps platform, built and
          measured end to end) plus small free-standing prototypes, each reverse-engineering one
          company&rsquo;s publicly stated data-systems bottleneck and solving a slice of it, honestly
          measured. The same standard of evidence in both, so the reader sees one discipline
          applied at two densities, not a pile of demos.
        </p>

        {/* the story menu */}
        <div className="mt-16 grid gap-6 md:grid-cols-2">
          {UNIT_CARDS.map((card) => (
            <article
              key={card.href}
              className="flex flex-col rounded-lg border border-rule bg-bg-1/70 p-8 transition hover:shadow-[var(--shadow-paper)]"
            >
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-sm border border-rule px-3 py-1 font-mono text-xs uppercase text-ink-2">
                  {card.runs ?? "live in your browser"}
                </span>
              </div>
              <h2 className="text-3xl leading-tight text-ink-0">{card.title}</h2>
              <p className="mt-5 text-base leading-7 text-ink-1">{card.hook}</p>
              <p className="mt-3 font-mono text-sm leading-6 text-ink-0">
                <span aria-hidden="true">▸</span> {card.action}
              </p>
              <p className="mt-4 flex-1 text-sm leading-6 text-ink-2">
                {card.numbers}
                {card.caveat ? <span className="mt-2 block">{card.caveat}</span> : null}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-sm">
                <Link
                  href={card.href}
                  className="focus-ring inline-flex items-center gap-2 rounded-sm text-accent"
                >
                  {card.cta ?? "Run the demo"}
                </Link>
                {card.source ? (
                  <a
                    href={card.source}
                    className="focus-ring inline-flex items-center gap-2 rounded-sm text-ink-1 hover:text-accent"
                  >
                    Source
                  </a>
                ) : null}
              </div>
              <p className="mt-4 border-t border-rule pt-3 font-mono text-xs uppercase text-ink-2">
                {card.meta}
              </p>
            </article>
          ))}

          {/* the flagship atlas */}
          <article className="flex flex-col rounded-lg border border-rule bg-bg-1/40 p-8">
            <h2 className="text-3xl leading-tight text-ink-0">Agentic MLOps platform</h2>
            <p className="mt-5 text-base leading-7 text-ink-1">
              The deep one, still being built. One platform proving one claim: the classic MLOps
              loop still holds when the thing served is an LLM agent, once you add a token/cost axis
              and a reasoning-trace artifact.
            </p>
            <p className="mt-3 flex-1 font-mono text-sm leading-6 text-ink-0">
              <span aria-hidden="true">▸</span> Take the guided tour: three acts, seven stops, then
              explore all fourteen lifecycle stations.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-sm">
              <Link
                href="/projects/agentic-mlops"
                className="focus-ring inline-flex items-center gap-2 rounded-sm text-accent"
              >
                Open the atlas
              </Link>
            </div>
            <p className="mt-4 border-t border-rule pt-3 font-mono text-xs uppercase text-ink-2">
              the deep case study · ten units
            </p>
          </article>
        </div>

        {/* the competency grid */}
        <div className="mt-16">
          <p className="font-mono text-xs uppercase text-ink-2">coverage · one bottleneck class per row</p>
          <ul className="mt-6 divide-y divide-rule border-y border-rule">
            {CLASSES.map((c) => (
              <li key={c.key} className="flex flex-wrap items-center gap-x-6 gap-y-2 py-4">
                <span className="min-w-[16rem] flex-1 text-ink-0">{c.name}</span>
                {c.cover.href ? (
                  <Link
                    href={c.cover.href}
                    className="focus-ring inline-flex items-center gap-2 rounded-sm border border-accent/40 bg-accent/10 px-3 py-1 font-mono text-xs text-accent"
                  >
                    {c.cover.label}
                  </Link>
                ) : (
                  <span className="rounded-sm border border-rule px-3 py-1 font-mono text-xs text-ink-1">{c.cover.label}</span>
                )}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-14 border-t border-rule pt-8">
          <Link href="/projects" className="focus-ring inline-flex items-center gap-2 rounded-sm font-mono text-sm text-ink-1 hover:text-accent">
            All projects
          </Link>
        </div>
      </div>
    </section>
  );
}
