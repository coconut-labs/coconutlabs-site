"use client";

import { type ReactNode, useEffect, useRef } from "react";

export type Ground = "ink" | "red" | "bench" | "copper" | "white";

/* One full screen on one ground, with the ring in it.

   The ring is position: fixed inside a section that clips itself, so it holds
   its place in the window while the section's edge travels across it. Scrolling
   from one scene to the next cuts the ring from one material to another along
   that edge. That is all CSS; nothing here listens to scroll. On a narrow
   screen the ring sits in the flow above the text (styles/scenes.css).

   data-seen starts the entry animations. It is only ever set by script, so
   without script, or before it runs, everything is simply visible. */
export function Scene({
  ground,
  ring,
  children,
  id,
  className = "",
  labelledBy,
}: {
  ground: Ground;
  ring: ReactNode;
  children: ReactNode;
  id?: string;
  className?: string;
  labelledBy?: string;
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.dataset.seen = "no";
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        el.dataset.seen = "yes";
        io.disconnect();
      },
      { threshold: 0.3 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section
      aria-labelledby={labelledBy}
      className={`scene ground ground-${ground} ${className}`.trim()}
      id={id}
      ref={ref}
    >
      <div aria-hidden="true" className="scene-ring">
        {ring}
      </div>
      <div className="scene-body">{children}</div>
    </section>
  );
}
