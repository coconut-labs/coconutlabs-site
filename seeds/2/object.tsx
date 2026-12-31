import { Turntable } from "@/components/brand/Turntable";
import type { SeedObjectProps, Subject } from "@/lib/seed";
import { SPINS } from "./spins";

const WIDTHS = [900, 1600, 2400];

/* One still per subject, cut from the same render as the home page, and the
   same moment from 25 places around it. */
const STILL: Record<Subject, keyof typeof SPINS> = {
  ironwright: "husk",
  kvwarden: "shell",
  mlxd: "flesh",
  demos: "water",
  "coconut-os": "whole",
  lost: "cracked",
};

export function SeedObject({ of, eager = false }: SeedObjectProps) {
  return (
    <Turntable spin={SPINS[STILL[of]]}>
      {/* Already sized and encoded, and an export has no image optimiser. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        alt=""
        className="size-full object-contain"
        decoding="async"
        fetchPriority={eager ? "high" : "auto"}
        height={900}
        loading={eager ? "eager" : "lazy"}
        sizes="(max-width: 899px) 76vw, 480px"
        src={`/seeds/2/still/${STILL[of]}-900.avif`}
        srcSet={WIDTHS.map((w) => `/seeds/2/still/${STILL[of]}-${w}.avif ${w}w`).join(", ")}
        width={900}
      />
    </Turntable>
  );
}
