import Link from "next/link";
import Disclosure from "@/components/demos/Disclosure";
import Steps from "@/components/demos/Steps";
import { ProjectHero } from "@/components/projects/ProjectHero";
import { STATE } from "@/lib/estate";
import { IRONWRIGHT_APP } from "@/lib/seed";
import { buildMetadata } from "@/lib/seo";
import { SeedObject } from "@seed/object";
import Demo from "./Demo";
import Commands from "./demo/Commands";

export const metadata = buildMetadata({
  title: "Ironwright · Coconut Labs",
  description:
    "A company that runs on mainframe files and CSV drops, taken to the point where an AI agent can make a business decision on it, safely. Five industry packs, $0, local.",
  path: "/projects/ironwright",
});

const RUN_IT = "uvx --from git+https://github.com/ShreyPatel4/ironwright ironwright demo";

const FILMS = [
  {
    id: "retail",
    title: "Brightline Retail",
    question: "Why is this item underperforming in this store, and what do we do?",
  },
  {
    id: "supply_chain",
    title: "Corvane Distribution",
    question: "This shipment is late. Why, and expedite, reroute, or just tell the customer?",
  },
  {
    id: "banking_aml",
    title: "Harborview Bank",
    question: "Is this AML alert worth escalating, or can it be recommended for closure?",
  },
  {
    id: "insurance_claims",
    title: "Granite Mutual",
    question: "Fast track this claim, send it to coverage review, or refer it to SIU?",
  },
];

export default function IronwrightPage() {
  return (
    <>
      <ProjectHero
        ground="red"
        loud
        name="Ironwright"
        ring={<SeedObject detail eager of="ironwright" />}
        specs={[
          { label: "state", value: STATE.ironwright },
          { label: "try it on", value: "five made-up companies" },
          { label: "costs", value: "$0, on your own machine, no API key" },
        ]}
        tagline="A company that runs on old iron: mainframe fixed-width files, aging databases, CSV drops. Ironwright takes it to the point where an AI agent can make a real business decision on top of that data, safely."
      >
        {IRONWRIGHT_APP ? (
          <a className="btn btn-solid focus-ring" href={IRONWRIGHT_APP}>
            Open the live demo
          </a>
        ) : null}
        <Link className={`btn ${IRONWRIGHT_APP ? "btn-line" : "btn-solid"} focus-ring`} href="/projects/ironwright/demo">
          Click through a recorded run
        </Link>
        <a className="btn btn-line focus-ring" href="https://github.com/ShreyPatel4/ironwright">
          Read the source
        </a>
      </ProjectHero>
    <section className="content-band">
      <div className="content-inner max-w-4xl">
        <h2 className="scene-title max-w-[20ch]">One engine, five businesses.</h2>
        <p className="mt-6 max-w-2xl text-xl leading-9 text-ink-1">
          Each made-up company has its own legacy mess, its own ontology, and its own agent. The
          recorded run needs no install and no account.
        </p>

        <p className="mt-8 max-w-2xl text-base leading-7 text-ink-1">
          Or run one on your own machine. You need git and{" "}
          <a
            className="focus-ring text-accent underline decoration-1 underline-offset-2"
            href="https://docs.astral.sh/uv/"
          >
            uv
          </a>
          . No clone, no API key, no account.
        </p>
        <div className="mt-4 max-w-2xl">
          <Commands text={RUN_IT} />
        </div>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-ink-1">
          It takes one made-up bank from its old files to decisions, and prints what policy refused.
          No model is called. It writes a folder named{" "}
          <span className="font-mono text-[13px]">data</span> where you run it, and about 700 MB of
          packages into uv&rsquo;s cache (Linux, commit cd191f7, 2026-12-30). It does not install the{" "}
          <span className="font-mono text-[13px]">ironwright</span> command. To get that one, for example
          to follow a case step by step, run{" "}
          <span className="font-mono text-[13px] [overflow-wrap:anywhere]">
            uv tool install git+https://github.com/ShreyPatel4/ironwright
          </span>
          .
        </p>

        <figure className="mt-10">
          <video
            className="w-full rounded-sm border border-rule"
            controls
            preload="none"
            poster="/ironwright/intro-poster.jpg"
            src="/ironwright/intro.mp4"
          />
          <figcaption className="mt-2 font-mono text-[12px] text-ink-2">
            The whole story in 3 min 41 s, rendered from the engine&rsquo;s own runs. Silent.
            Made in October 2026, so it shows four of the five packs.
          </figcaption>
        </figure>

        <div className="mt-12">
          <Steps
            items={[
              {
                label: "legacy in",
                text: "Fixed-width mainframe files, old SQLite applications, CSV drops, event streams. The mess is generated with the defects planted on purpose, so ground truth exists.",
              },
              {
                label: "lakehouse",
                text: "Bronze, silver, gold on Iceberg. Every write goes through write-audit-publish: branch, check, fast-forward. Bad loads never reach a reader.",
              },
              {
                label: "ontology",
                text: "Identity resolution with a provenance crosswalk, then objects, links, functions for reads and actions for writes.",
              },
              {
                label: "agent decides",
                text: "A LangGraph agent works the decision through ontology calls only, behind default-deny policy. Actions marked for approval stop for a human. Every action lands in a hash-chained audit log.",
              },
            ]}
          />
        </div>

        <h2 className="mt-14 text-2xl">The audit chain, verified here</h2>
        <p className="mt-3 max-w-2xl text-base leading-7 text-ink-1">
          The films show the run; this verifies its receipt. The retail pack&rsquo;s hash-chained
          audit log ships with this page, preimages and all, and your browser recomputes every
          SHA-256 digest and checks every link.
        </p>
        <div className="mt-6">
          <Demo />
        </div>

        <h2 className="mt-14 text-2xl">Five packs, five decisions</h2>
        <p className="mt-3 max-w-2xl text-base leading-7 text-ink-1">
          Each film below is rendered from the engine&rsquo;s own export for that pack: the
          numbers, runs and traces on screen are what the engine actually produced. 1 min 34 s
          each, silent. They cover the first four packs.
        </p>

        <div className="mt-8 grid gap-6 sm:grid-cols-2">
          {FILMS.map((f) => (
            <figure key={f.id}>
              <video
                className="w-full rounded-sm border border-rule"
                controls
                preload="none"
                poster={`/ironwright/films/${f.id}.jpg`}
                src={`/ironwright/films/${f.id}.mp4`}
              />
              <figcaption className="mt-2 text-sm leading-6 text-ink-1">
                <span className="font-mono text-[12px] text-ink-0">{f.title}</span>
                <br />
                {f.question}
              </figcaption>
            </figure>
          ))}
        </div>

        <p className="mt-8 max-w-2xl text-base leading-7 text-ink-1">
          The fifth pack, Quillback Casualty, landed on 2026-11-04 and has no film yet. Its
          question: was this loss covered on the loss date, or does a person need to review the
          coverage?
        </p>

        <div className="mt-14 border-t border-rule">
          <h2 className="sr-only">Go deeper</h2>

          <Disclosure summary="What runs where, and what it costs" defaultOpenDesktop>
            <p className="max-w-2xl text-base leading-7 text-ink-1">
              Everything runs on a laptop for $0: no Docker, no API keys, no cloud account. The
              lakehouse is PyIceberg on SQLite with DuckDB reads. The agent runs offline by
              default; pointing it at a hosted model is a config change, not a code change. The
              suite had 9 tests when this page first shipped on 2026-10-13. On 2026-12-30 the{" "}
              <a
                className="focus-ring text-accent underline decoration-1 underline-offset-2"
                href="https://github.com/ShreyPatel4/ironwright/actions/runs/52851385042"
              >
                CI run on main
              </a>{" "}
              (commit cd191f7, GitHub-hosted Linux) passed 3,797 tests with 0 failures. It skipped 154,
              and 4 more failed as expected.
              GitHub shows the test log only when you are signed in. CI also runs
              all five packs end to end and fails if any eval fails.
            </p>
          </Disclosure>

          <Disclosure summary="What changed since the films, and what is not ready" defaultOpenDesktop>
            <p className="max-w-2xl text-base leading-7 text-ink-1">
              The repository now also holds a version for teams: sign up, upload exports from your
              own systems, and run the same gated pipeline over them.{" "}
              {IRONWRIGHT_APP
                ? "The live demo is that version with the door set to visitors: you can read everything in it and change nothing. There is no hosted service to sign up for."
                : "It runs on your own machine. It is not deployed anywhere, and there is no hosted service to sign up for."}
            </p>
            <p className="mt-4 max-w-2xl text-base leading-7 text-ink-1">
              Our own QA says it is not ready to launch. It named six defects to fix first. As of
              2026-12-28 (commit 5bf16d5), five are fixed on main. The sixth is the limit on sign-in
              tries: people who came through this site would be counted as one visitor, so one
              person could lock out the rest. The fix is written on both sides, but it is not
              switched on and has never run behind a real proxy. Less severe accessibility problems
              are also still open. The{" "}
              <a
                className="focus-ring text-accent underline decoration-1 underline-offset-2"
                href="https://github.com/ShreyPatel4/ironwright/blob/main/docs/review/2026-11-production-qa.md"
              >
                full QA report
              </a>{" "}
              is public, with what broke and what held. Its last entry on main is
              older than this site&rsquo;s half of the fix.
            </p>
          </Disclosure>

          <Disclosure summary="Two more films, and why they do not count">
            <p className="max-w-2xl text-base leading-7 text-ink-1">
              Healthcare and investing films exist too, rendered from hand-written specs rather
              than engine runs. They are ideation, not evidence, so they are not shown beside the
              real packs. They ship with the source and are labeled the same way there.
            </p>
          </Disclosure>

          <Disclosure summary="The policy and audit posture">
            <p className="max-w-2xl text-base leading-7 text-ink-1">
              Policy is Cedar-style and default deny: an action either has a permit or it does
              not run. Some actions are forbidden to agents outright. Others are permitted but wait
              for a person to approve them. Model output never picks an action and never reaches a tool argument. The
              audit log is hash-chained, so editing history breaks the chain visibly.
            </p>
          </Disclosure>

          <Disclosure summary="Where the source is">
            <p className="max-w-2xl text-base leading-7 text-ink-1">
              Everything on this page is reproducible from{" "}
              <a
                className="focus-ring text-accent underline decoration-1 underline-offset-2"
                href="https://github.com/ShreyPatel4/ironwright"
              >
                github.com/ShreyPatel4/ironwright
              </a>
              : the engine, the five packs, the tests, and the scripts that rendered these very
              films from the engine&rsquo;s own exports. To run the tests, clone it, run{" "}
              <span className="font-mono text-[13px]">make install</span>, then{" "}
              <span className="font-mono text-[13px]">make test</span>. Tests that need Postgres, an
              object store or a browser are skipped if you do not have them, so your count can
              differ from CI&rsquo;s.
            </p>
          </Disclosure>
        </div>
      </div>
    </section>
    </>
  );
}
