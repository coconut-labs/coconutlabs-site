"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { type Spin, Spinner } from "@/lib/spin";
import { follow, handFor, still } from "@/lib/turn";

/** A picture that turns. The child is the resting picture, which is all there
    is without script, with reduced motion, or until the others are in. */
export function Turntable({ spin, children }: { spin: Spin; children: ReactNode }) {
  const root = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = root.current;
    const cv = canvas.current;
    const ctx = cv?.getContext("2d");
    if (!el || !cv || !ctx || still()) return;

    const { hand, done } = handFor(el);
    const release = hand.hold(el);
    let spinner: Spinner | null = null;
    let turn = 0;

    const draw = (t: number) => {
      turn = t;
      const px = Math.round(el.clientWidth * Math.min(3, window.devicePixelRatio || 1));
      if (!spinner || !px) return;
      if (cv.width !== px) cv.width = cv.height = px;
      ctx.clearRect(0, 0, px, px);
      const from = spinner.paint(ctx, t, 0, 0, px);
      el.dataset.turn = t.toFixed(3);
      if (from) {
        el.dataset.turns = "yes";
        el.dataset.sharp = `${from}/${px}`;
      } else delete el.dataset.turns;
    };

    // Not before the page is up, and only for what is about to be seen.
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting || spinner) return;
        io.disconnect();
        spinner = new Spinner(spin, () => draw(turn));
        draw(turn);
      },
      { rootMargin: "50% 0px" },
    );
    const start = () => io.observe(el);
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });

    const leave = follow(el, hand, draw);
    const ro = new ResizeObserver(() => draw(turn));
    ro.observe(el);
    return () => {
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("load", start);
      leave();
      release();
      done();
      spinner?.close();
      delete el.dataset.turns;
    };
  }, [spin]);

  return (
    <span className="turntable" ref={root}>
      {children}
      <canvas className="turntable-canvas" ref={canvas} />
    </span>
  );
}
