import type { SeedObjectProps, Subject } from "@/lib/seed";

/* A part of the machine per subject, rendered from the model the home page
   runs (scripts/brand/seed3/machine.py). */
const STILL: Record<Subject, string> = {
  ironwright: "drum",
  kvwarden: "gate",
  mlxd: "wheel",
  demos: "tubes",
  "coconut-os": "spiral",
  lost: "whole",
};

export function SeedObject({ of, eager = false }: SeedObjectProps) {
  return (
    // Already sized and encoded, and an export has no image optimiser.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      alt=""
      className="porthole size-full object-contain"
      decoding="async"
      fetchPriority={eager ? "high" : "auto"}
      height={900}
      loading={eager ? "eager" : "lazy"}
      src={`/seeds/3/still/${STILL[of]}.avif`}
      width={900}
    />
  );
}
