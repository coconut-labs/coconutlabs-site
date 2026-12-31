"use client";

import { KVWARDEN } from "@/lib/claims";
import { setLimit, useLimit } from "./limit";

const WAYS = [
  { on: true, name: "Limit per user", ms: KVWARDEN.withLimit, ratio: KVWARDEN.withLimitRatio },
  { on: false, name: "No limit", ms: KVWARDEN.noLimit, ratio: KVWARDEN.noLimitRatio },
] as const;

/** Swings the gate in the machine, and swaps the measured number beside it. */
export function LimitSwitch() {
  const on = useLimit();
  const now = WAYS[on ? 0 : 1];
  return (
    <>
      <fieldset className="mt-5 border-0 p-0">
        <legend className="mb-2 text-[17px] text-ink-1">Work the gate:</legend>
        <div className="segmented">
          {WAYS.map((w) => (
            <label key={w.name}>
              <input checked={w.on === on} name="gate" onChange={() => setLimit(w.on)} type="radio" value={w.name} />
              {w.name}
            </label>
          ))}
        </div>
      </fieldset>
      <p aria-live="polite" className="lede mt-4 min-h-[4.9em] max-w-[42ch]">
        On a real GPU, {on ? "with the limit" : "without it"}, a quiet user waited{" "}
        <strong className="figure">{now.ms} ms</strong> for a first token at p99. That is {now.ratio}{" "}
        its wait with the GPU to itself.
        {on ? ` The price: ${KVWARDEN.refused} of the heavy user’s requests were refused.` : ""}
      </p>
    </>
  );
}
