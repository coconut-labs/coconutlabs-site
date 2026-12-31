import type { SeedObjectProps, Subject } from "@/lib/seed";

/* One still per subject, cut from the same render as the home page. */
const STILL: Record<Subject, string> = {
  ironwright: "husk",
  kvwarden: "shell",
  mlxd: "flesh",
  demos: "water",
  "coconut-os": "whole",
  lost: "cracked",
};

export function SeedObject({ of, eager = false }: SeedObjectProps) {
  return (
    // Already sized and encoded, and an export has no image optimiser.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      alt=""
      className="size-full object-contain"
      decoding="async"
      fetchPriority={eager ? "high" : "auto"}
      height={900}
      loading={eager ? "eager" : "lazy"}
      src={`/seeds/2/still/${STILL[of]}.avif`}
      width={900}
    />
  );
}
