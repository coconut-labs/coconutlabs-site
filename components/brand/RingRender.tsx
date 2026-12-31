type Material = "stone" | "iron" | "copper";

/** The ring rendered in a material. Decorative: the text beside it says
    everything it says. Two sizes, avif first, webp behind it. */
export function RingRender({ material, eager = false }: { material: Material; eager?: boolean }) {
  const set = (ext: string) => `/brand/ring-${material}-760.${ext} 760w, /brand/ring-${material}-1400.${ext} 1400w`;
  const sizes = "(max-width: 899px) 76vw, 40vw";
  return (
    <picture>
      <source sizes={sizes} srcSet={set("avif")} type="image/avif" />
      <img
        alt=""
        className="ring-img"
        decoding="async"
        fetchPriority={eager ? "high" : "auto"}
        height={760}
        loading={eager ? "eager" : "lazy"}
        sizes={sizes}
        src={`/brand/ring-${material}-760.webp`}
        srcSet={set("webp")}
        width={760}
      />
    </picture>
  );
}
