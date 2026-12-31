"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { follow, handFor, still } from "@/lib/turn";
import { type Engine, LENS, openEngine } from "./engine";

/* A round window onto the machine, with the marbles going past it. Every window
   on a page looks at the same machine: it is drawn once for each and copied. */

export type Look = { at: readonly [number, number, number]; tall: number; turn: number; up: number };

/** Radians either way. */
const ROUND = 0.75;

let machine: Promise<Engine> | null = null;
let windows = 0;
let passed = 0;

const share = () => (machine ??= openEngine(document.createElement("canvas")));

function leave() {
  if (--windows > 0) return;
  const was = machine;
  machine = null;
  was?.then((e) => e.close()).catch(() => {});
}

export function Porthole({ look, children }: { look: Look; children: ReactNode }) {
  const root = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = root.current;
    const cv = canvas.current;
    const ctx = cv?.getContext("2d");
    if (!el || !cv || !ctx || still()) return;

    let gone = false;
    let raf = 0;
    let turn = 0;
    let near = false;
    let engine: Engine | null = null;
    const { hand, done } = handFor(el);
    const release = hand.hold(el);
    const unfollow = follow(el, hand, (t) => {
      turn = t;
      el.dataset.turn = t.toFixed(3);
    });
    windows++;

    const half = Math.tan((LENS * Math.PI) / 360);
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!engine || !near || document.hidden) return;
      const px = Math.round(el.clientWidth * Math.min(engine.phone ? 2 : 3, window.devicePixelRatio || 1));
      if (!px) return;
      if (cv.width !== px) cv.width = cv.height = px;
      const from = engine.canvas;
      if (from.width < px || from.height < px) engine.size(px, px, 1);
      // Two windows, one machine: only the first of them lets time pass.
      if (now !== passed) {
        engine.pass(Math.min(100, Math.max(0, now - passed)));
        passed = now;
      }
      engine.shoot({
        at: look.at,
        dist: look.tall / 2 / half,
        yaw: (look.turn * Math.PI) / 180 - turn * ROUND,
        up: (look.up * Math.PI) / 180,
        w: px,
        h: px,
      });
      ctx.clearRect(0, 0, px, px);
      ctx.drawImage(from, 0, from.height - px, px, px, 0, 0, px, px);
      el.dataset.sharp = `${px}/${Math.round(el.clientWidth * (window.devicePixelRatio || 1))}`;
      if (!el.dataset.turns) el.dataset.turns = "yes";
    };

    let asked = false;
    const io = new IntersectionObserver(
      ([e]) => {
        near = !!e?.isIntersecting;
        if (!near || asked) return;
        asked = true;
        share()
          .then((e) => {
            if (gone) return;
            engine = e;
            e.canvas.addEventListener("webglcontextlost", lost);
            raf = requestAnimationFrame(tick);
          })
          .catch(() => {});
      },
      { rootMargin: "20% 0px" },
    );
    const lost = () => {
      cancelAnimationFrame(raf);
      delete el.dataset.turns;
    };
    const start = () => io.observe(el);
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });

    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("load", start);
      engine?.canvas.removeEventListener("webglcontextlost", lost);
      unfollow();
      release();
      done();
      leave();
      delete el.dataset.turns;
    };
  }, [look]);

  return (
    <span className="porthole" ref={root}>
      {children}
      <canvas ref={canvas} />
    </span>
  );
}
