"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { RingGauge } from "@/components/brand/RingGauge";
import { Scene } from "@/components/brand/Scene";
import { Turned } from "@/components/brand/Turned";
import { Specs } from "@/components/brand/Specs";
import { KVWARDEN } from "@/lib/claims";
import { STATE } from "@/lib/estate";

const SOLO = KVWARDEN.alone;
const ARMS = {
  off: {
    ms: KVWARDEN.noLimit,
    name: "No limit",
    note: `First come, first served. That is ${KVWARDEN.noLimitRatio} the quiet user’s wait with the GPU to itself.`,
  },
  on: {
    ms: KVWARDEN.withLimit,
    name: "Limit per user",
    note: `That is ${KVWARDEN.withLimitRatio} its wait with the GPU to itself. The price: ${KVWARDEN.refused} of the heavy user’s requests were refused.`,
  },
} as const;
type Arm = keyof typeof ARMS;

export function KvwardenScene() {
  const [arm, setArm] = useState<Arm>("on");
  const [shown, setShown] = useState<number>(ARMS.on.ms);
  const from = useRef<number>(ARMS.on.ms);
  const target = ARMS[arm].ms;

  useEffect(() => {
    const start = from.current;
    if (start === target) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      from.current = target;
      setShown(target);
      return;
    }
    const began = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - began) / 900);
      const value = t === 1 ? target : start + (target - start) * (1 - (1 - t) ** 4);
      from.current = value;
      setShown(value);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target]);

  return (
    <Scene
      ground="bench"
      labelledBy="kvwarden-title"
      ring={
        <Turned deep>
          <RingGauge
            label="ms to first token, p99"
            live={arm === "on"}
            marker={{ ms: SOLO, label: `alone ${SOLO}` }}
            ms={target}
            shown={shown}
          />
        </Turned>
      }
    >
      <div className="scene-copy">
        <h2 className="scene-title" id="kvwarden-title">
          KVWarden limits what one heavy user can do to the rest.
        </h2>
        <fieldset className="mt-7 border-0 p-0">
          <legend className="mb-3 max-w-[42ch] text-[17px] leading-7 text-ink-1">
            Two users share one GPU and one of them floods it. How long does the quiet one wait for
            its first token?
          </legend>
          <div className="segmented">
            {(Object.keys(ARMS) as Arm[]).map((key) => (
              <label key={key}>
                <input checked={arm === key} name="kv-arm" onChange={() => setArm(key)} type="radio" value={key} />
                {ARMS[key].name}
              </label>
            ))}
          </div>
        </fieldset>
        <p aria-live="polite" className="lede mt-5 min-h-[4.7em] max-w-[42ch]">
          <strong className="font-medium text-ink-0">{target} ms at p99.</strong> {ARMS[arm].note}
        </p>
        <Specs
          className="mt-4 max-w-[30rem]"
          items={[
            { label: "state", value: STATE.kvwarden },
            { label: "measured on", value: KVWARDEN.regime },
            { label: "sample", value: KVWARDEN.sample },
          ]}
        />
        <div className="mt-7 flex flex-wrap gap-3">
          <Link className="btn btn-solid focus-ring" href="/evidence/benchmarks">
            See the full numbers
          </Link>
          <Link className="btn btn-line focus-ring" href="/projects/kvwarden">
            About KVWarden
          </Link>
        </div>
      </div>
    </Scene>
  );
}
