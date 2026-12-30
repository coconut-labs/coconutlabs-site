"use client";

import { useRef, useState } from "react";
import PresetButton from "@/components/demos/PresetButton";
import data from "./runs.json";

/* A replay, not a live agent. runs.json is cut from the engine's own export by
   scripts/ironwright-demo-data.mjs. Everything shown here is in that file. The
   only words added are the plain readings of the engine's status codes. */

type Attempt = { action: string; status: string; reason: string };
type Path = {
  ref: string;
  count: number;
  diagnosis: string;
  subject: string;
  narrative: string;
  cited: string[];
  attempts: Attempt[];
  review: { approved: boolean; by: string } | null;
  end: string;
};
type Pack = {
  id: string;
  company: string;
  question: string;
  sources: { label: string; sample: string }[];
  systems: number;
  cases: number;
  correct: number;
  paths: Path[];
};

const PACKS = (data as { packs: Pack[] }).packs;

const words = (code: string) => code.replaceAll("_", " ");
const plural = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`;

const DONE = { glyph: "✓", tone: "text-success", text: "allowed and recorded" };
const ATTEMPT: Record<string, typeof DONE> = {
  denied: { glyph: "✕", tone: "text-danger", text: "refused by policy" },
  needs_approval: { glyph: "●", tone: "text-accent", text: "stopped, needs a person" },
};

const END: Record<string, string> = {
  applied: "Recorded in the new platform. Nothing was sent to an old system.",
  applied_pending_sync: "Recorded, and a message to the old system was queued. Delivery came later and can fail.",
  no_action: "Nothing to do. The agent took no action.",
};

function turn(path: Path): string {
  const refused = path.attempts.some((a) => a.status === "denied");
  if (refused && path.review) return "refused, then a person approved";
  if (refused) return "refused, then took the allowed step";
  if (path.review) return "waited for a person";
  if (path.attempts.length === 0) return "no action needed";
  return "allowed by policy";
}

/* Open on a case where policy said no: that is what the page is for. */
const opening = (pack: Pack) =>
  pack.paths.find((p) => p.attempts.some((a) => a.status === "denied")) ?? pack.paths[0];

const LABEL = "font-mono text-[10.5px] uppercase tracking-[0.1em] text-ink-2";

export default function Replay() {
  const [pack, setPack] = useState(PACKS[0]);
  const detail = useRef<HTMLDivElement>(null);
  const [picked, setPicked] = useState<Path>();
  if (!pack) return null;
  const path = picked ?? opening(pack);
  if (!path) return null;

  /* Below md the case sits under the list, out of sight after a tap. */
  function open(next: Path) {
    setPicked(next);
    if (window.matchMedia("(max-width: 767px)").matches) {
      detail.current?.scrollIntoView({ block: "start" });
    }
  }

  function pick(next: Pack) {
    setPack(next);
    setPicked(undefined);
  }

  return (
    <section className="rounded-sm border border-rule bg-bg-1" data-testid="replay">
      <div className="border-b border-rule p-5 md:p-7">
        <h2 className={LABEL}>1 · pick a company</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {PACKS.map((p) => (
            <PresetButton active={p.id === pack.id} key={p.id} onClick={() => pick(p)}>
              {p.company}
            </PresetButton>
          ))}
        </div>
        <p className="mt-5 max-w-2xl text-lg leading-8 text-ink-0">{pack.question}</p>
        <details className="mt-3">
          <summary className="focus-ring cursor-pointer rounded-sm font-mono text-[12px] text-ink-1 hover:text-accent">
            First lines of the old files ({pack.sources.length} of {pack.systems} sources{pack.systems > pack.sources.length ? ", the rest are databases" : ""})
          </summary>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {pack.sources.map((s) => (
              <div className="min-w-0" key={s.label}>
                <p className="text-sm text-ink-1">{s.label}</p>
                <pre
                  aria-label={s.label}
                  className="focus-ring mt-2 overflow-x-auto rounded-sm border border-rule bg-bg-2 p-3 font-mono text-[11px] leading-5 text-ink-1"
                  role="region"
                  tabIndex={0}
                >
                  {s.sample}
                </pre>
              </div>
            ))}
          </div>
        </details>
      </div>

      <div className="grid md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="border-b border-rule p-5 md:border-b-0 md:border-r md:p-7">
          <h2 className={LABEL}>2 · open a case</h2>
          <p className="mt-2 text-sm leading-6 text-ink-1">
            {plural(pack.cases, "case")}, {pack.paths.length} different ways through. One case stands
            for each. Grouped by what the agent found and did.
          </p>
          <ul className="mt-4 grid gap-2">
            {pack.paths.map((p) => (
              <li key={p.ref}>
                <button
                  aria-pressed={p === path}
                  className={`focus-ring w-full rounded-sm border px-3 py-2.5 text-left transition hover:border-accent ${
                    p === path ? "border-accent bg-accent/10" : "border-rule"
                  }`}
                  onClick={() => open(p)}
                  type="button"
                >
                  <span className="block text-sm font-semibold text-ink-0">{words(p.diagnosis)}</span>
                  <span className="mt-1 block font-mono text-[11px] leading-5 text-ink-1">
                    {plural(p.count, "case")} · {turn(p)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="min-w-0 scroll-mt-20 p-5 md:p-7" data-testid="case" ref={detail}>
          <p className="sr-only" role="status">
            Showing {words(path.diagnosis)}, {turn(path)}
          </p>
          <h2 className={LABEL}>3 · what the agent did</h2>
          <p className="mt-2 font-mono text-[12px] leading-5 text-ink-1">{path.subject}</p>

          <h3 className="mt-6 text-base">What it found</h3>
          <p className="mt-2 text-base leading-7 text-ink-1">{path.narrative}</p>
          <p className="mt-2 font-mono text-[11px] leading-5 text-ink-2">
            evidence cited: {path.cited.map(words).join(" · ")}
          </p>

          {path.attempts.length > 0 ? (
            <>
              <h3 className="mt-6 text-base">What it tried</h3>
              <ol className="mt-3 grid gap-2">
                {path.attempts.map((a) => {
                  const said = ATTEMPT[a.status] ?? DONE;
                  return (
                    <li className="rounded-sm border border-rule bg-bg-2 px-4 py-3" key={a.action}>
                      <p className="text-sm text-ink-0">
                        {words(a.action)}{" "}
                        <span className={`font-mono text-[12px] ${said.tone}`}>
                          <span aria-hidden="true">{said.glyph}</span> {said.text}
                        </span>
                      </p>
                      {a.status === "denied" ? (
                        <p className="mt-1 font-mono text-[11px] leading-5 text-ink-2">policy: {a.reason}</p>
                      ) : null}
                    </li>
                  );
                })}
                {path.review ? (
                  <li className="rounded-sm border border-rule bg-bg-2 px-4 py-3">
                    <p className="text-sm text-ink-0">
                      Reviewer {path.review.approved ? "approved" : "rejected"} it{" "}
                      <span className="font-mono text-[12px] text-ink-2">
                        {path.review.by.replace("user:", "")} · simulated
                      </span>
                    </p>
                  </li>
                ) : null}
              </ol>
            </>
          ) : null}

          <h3 className="mt-6 text-base">How it ended</h3>
          <p className="mt-2 text-base leading-7 text-ink-1">{END[path.end]}</p>
        </div>
      </div>

      <p className="border-t border-rule px-5 py-4 font-mono text-[11px] leading-5 text-ink-2 md:px-7">
        {pack.company}: {pack.correct} of {pack.cases} diagnoses match the answer key · one run,{" "}
        {data.recorded}, commit {data.commit} · no model called
      </p>
    </section>
  );
}
