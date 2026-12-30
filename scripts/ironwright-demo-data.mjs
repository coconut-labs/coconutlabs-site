#!/usr/bin/env node
/* Cuts the Ironwright web export down to what /projects/ironwright/demo shows.

   In a clone of https://github.com/ShreyPatel4/ironwright:
     uv sync && uv run ironwright run --pack all
   Then here:
     node scripts/ironwright-demo-data.mjs <ironwright>/web/data <commit> <run date>

   Every string and count comes from the export. Cases that took the same path
   (same diagnosis, same attempts, same answers, same end) are grouped, and the
   first one by key stands for its group. The sort matters: the engine may list
   cases in a different order from run to run. Timings are left out, because
   they belong to the machine that made the export. Delivery counts can change
   between runs, because the engine draws its simulated timeouts at random. */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const PACKS = ["retail", "supply_chain", "banking_aml", "insurance_claims", "insurance_policy"];
const [dir, commit, recorded] = process.argv.slice(2);
if (!dir || !commit || !recorded) {
  console.error("usage: ironwright-demo-data.mjs <web/data dir> <commit> <run date>");
  process.exit(1);
}

const byKey = (a, b) => (a.gt_key < b.gt_key ? -1 : a.gt_key > b.gt_key ? 1 : 0);

const packs = PACKS.map((id) => {
  const d = JSON.parse(readFileSync(join(dir, `${id}.json`), "utf8"));
  const [uc] = Object.values(d.agents);
  const [score] = Object.values(d.evals.layers.find((l) => l.layer === "agents").metrics);
  if (uc.llm !== "offline-template") throw new Error(`${id}: the page says no model was called, but llm is ${uc.llm}`);

  const groups = new Map();
  for (const r of [...uc.runs].sort(byKey)) {
    const attempts = (r.proposal?.attempts ?? []).map(({ action, status, reason }) => ({ action, status, reason }));
    const review = r.review ? { approved: r.review.approved, by: r.review.by } : null;
    if (r.review && !/simulated reviewer/.test(r.review.note)) throw new Error(`${id}: ${r.gt_key} was not a simulated review`);
    const path = JSON.stringify([r.diagnosis, attempts, review, r.outcome.status]);
    if (!groups.has(path)) {
      groups.set(path, {
        ref: r.gt_key,
        count: 0,
        diagnosis: r.diagnosis,
        subject: Object.values(r.objects).join(", "),
        narrative: r.narrative.replace(/\s*\[ev:[^\]]+\]/g, "").trim(),
        cited: r.cited.map((c) => c.split("#")[0]),
        attempts,
        review,
        end: r.outcome.status,
      });
    }
    groups.get(path).count += 1;
  }

  return {
    id,
    company: d.title,
    question: d.decision,
    sources: d.legacy.filter((s) => s.kind !== "sqlite" && s.sample).map((s) => ({ label: s.label, sample: s.sample })),
    systems: d.legacy.length,
    cases: uc.runs.length,
    delivered: uc.outbox.delivered,
    failed: uc.outbox.failed_compensated,
    correct: Math.round(score.accuracy * score.decisions),
    paths: [...groups.values()],
  };
});

writeFileSync("app/projects/ironwright/demo/runs.json", `${JSON.stringify({ commit, recorded, packs }, null, 1)}\n`);
for (const p of packs) console.log(p.id, `${p.cases} cases, ${p.correct} correct, ${p.paths.length} paths`);
