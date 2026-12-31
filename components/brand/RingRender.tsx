import type { Spin } from "@/lib/spin";
import { Turntable } from "./Turntable";

type Material = "stone" | "iron" | "copper";

/* From scripts/brand/render-ring.cjs: straight on, with no perspective. */
const spin = (m: Material): Spin => ({ dir: `/brand/turn/${m}`, frames: 25, sizes: [500, 1000, 1600], view: { up: 0, k: 1 / 1.06, inv: 0 } });
const SPINS: Record<Material, Spin> = { stone: spin("stone"), iron: spin("iron"), copper: spin("copper") };

/** The ring rendered in a material. Decorative: the text beside it says
    everything it says. Three sizes, avif first, webp behind it. It can be turned. */
export function RingRender({ material, eager = false }: { material: Material; eager?: boolean }) {
  const set = (ext: string, widths: number[]) => widths.map((w) => `/brand/ring-${material}-${w}.${ext} ${w}w`).join(", ");
  const sizes = "(max-width: 899px) 76vw, 40vw";
  return (
    <Turntable spin={SPINS[material]}>
      <picture>
        <source sizes={sizes} srcSet={set("avif", [760, 1400, 2400])} type="image/avif" />
        <img
          alt=""
          className="ring-img"
          decoding="async"
          fetchPriority={eager ? "high" : "auto"}
          height={760}
          loading={eager ? "eager" : "lazy"}
          sizes={sizes}
          src={`/brand/ring-${material}-760.webp`}
          srcSet={set("webp", [760, 1400])}
          width={760}
        />
      </picture>
    </Turntable>
  );
}
