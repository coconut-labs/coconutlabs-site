import { RingConstruction } from "@/components/brand/RingConstruction";
import { RingGauge } from "@/components/brand/RingGauge";
import { RingRender } from "@/components/brand/RingRender";
import { Turned } from "@/components/brand/Turned";
import type { SeedObjectProps } from "@/lib/seed";

export function SeedObject({ of, eager = false, detail = false }: SeedObjectProps) {
  if (of === "ironwright") return <RingRender eager={eager} material="iron" />;
  if (of === "mlxd") return <RingRender eager={eager} material="copper" />;
  if (of === "kvwarden") {
    return (
      <Turned deep>
        {detail ? (
          <RingGauge label="ms to first token, p99" live marker={{ ms: 52.4, label: "alone 52.4" }} ms={61.5} />
        ) : (
          <RingGauge live ms={61.5} />
        )}
      </Turned>
    );
  }
  // The page that was not drawn: guides only, the two circles still dashed.
  return (
    <Turned className={of === "lost" ? "ring-unbuilt" : undefined} deep>
      <RingConstruction />
    </Turned>
  );
}
