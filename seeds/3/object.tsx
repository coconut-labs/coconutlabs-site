import type { SeedObjectProps, Subject } from "@/lib/seed";
import { type Look, Porthole } from "./Porthole";

const WIDTHS = [900, 1600, 2400];

/* A part of the machine per subject. The still is rendered from the same model
   from the same place: VIEWS in scripts/brand/seed3/machine.py. */
const LOOKS: Record<Subject, Look & { still: string }> = {
  ironwright: { still: "drum", at: [-1, 8.55, 0], tall: 3.5, turn: 20, up: 12 },
  kvwarden: { still: "gate", at: [-0.1, 6.35, 0], tall: 4.6, turn: 24, up: 16 },
  mlxd: { still: "wheel", at: [-0.1, 2.75, -0.3], tall: 4.2, turn: 22, up: 14 },
  demos: { still: "tubes", at: [-0.4, 0.45, -0.3], tall: 3.3, turn: 20, up: 12 },
  "coconut-os": { still: "spiral", at: [-0.1, 4.2, -0.5], tall: 3.6, turn: 24, up: 16 },
  lost: { still: "whole", at: [-0.05, 4.05, -0.4], tall: 13, turn: 24, up: 14 },
};

export function SeedObject({ of, eager = false }: SeedObjectProps) {
  return (
    <Porthole look={LOOKS[of]}>
      {/* Already sized and encoded, and an export has no image optimiser. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        alt=""
        decoding="async"
        fetchPriority={eager ? "high" : "auto"}
        height={900}
        loading={eager ? "eager" : "lazy"}
        sizes="(max-width: 899px) 76vw, 480px"
        src={`/seeds/3/still/${LOOKS[of].still}-900.avif`}
        srcSet={WIDTHS.map((w) => `/seeds/3/still/${LOOKS[of].still}-${w}.avif ${w}w`).join(", ")}
        width={900}
      />
    </Porthole>
  );
}
