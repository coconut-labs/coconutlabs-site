"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { filmAt } from "@/lib/film";
import { TWO_COLUMNS } from "@/lib/stage-query";
import { Hand, leanNow, onStage, still } from "@/lib/turn";
import { LENS, openEngine } from "./engine";

/* The marble machine in one canvas held behind the words. It can be dragged
   round, and it leans to the pointer. If it cannot run, or the reader wants
   less motion or less data, the stills stay. */

type View = { at: [number, number, number]; tall: number; wide: number; turn: number; up: number };

/* What each step looks at: a point, how much height and width around it has to
   fit, and from where. */
const VIEWS: View[] = [
  { at: [-0.15, 4.15, -0.4], tall: 11.6, wide: 7.4, turn: 24, up: 13 },
  { at: [-0.75, 8.5, -0.2], tall: 3.7, wide: 5.4, turn: 18, up: 10 },
  { at: [0.05, 6.2, 0], tall: 4.4, wide: 5.6, turn: 26, up: 17 },
  { at: [-0.35, 2.75, -0.3], tall: 3.9, wide: 4.6, turn: 24, up: 15 },
  { at: [-0.45, 0.45, -0.3], tall: 3.6, wide: 4.2, turn: 18, up: 11 },
];

/** Radians a full drag takes it round. */
const ROUND = 1.5;

export function Machine({ grounds, children }: { grounds: string[]; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const steps = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    const cv = canvas.current;
    const list = steps.current;
    if (!el || !cv || !list || still()) return;

    let gone = false;
    let undo = () => {};
    start(el, cv, list, grounds, () => gone)
      .then((stop) => {
        if (gone) stop();
        else undo = stop;
      })
      .catch(() => {
        delete el.dataset.live;
      });
    return () => {
      gone = true;
      undo();
    };
  }, [grounds]);

  return (
    <div className={`stage ground ground-${grounds[0]}`} ref={root}>
      <div aria-hidden="true" className="stage-hold">
        <canvas className="stage-film" ref={canvas} />
      </div>
      <div className="stage-steps" ref={steps}>
        {children}
      </div>
    </div>
  );
}

async function start(el: HTMLElement, cv: HTMLCanvasElement, list: HTMLElement, grounds: string[], gone: () => boolean) {
  const engine = await openEngine(cv);
  if (gone()) {
    engine.close();
    return () => {};
  }
  const { run } = engine;
  const columns = window.matchMedia(TWO_COLUMNS);
  let tops: number[] = [];
  const best = Math.min(2, window.devicePixelRatio || 1);
  let ratio = best;
  let tries = 0;
  const size = () => {
    const w = cv.clientWidth;
    const h = cv.clientHeight;
    if (!w || !h) return;
    engine.size(w, h, ratio);
    el.dataset.sharp = `${Math.round(w * ratio)}/${Math.round(w * (window.devicePixelRatio || 1))}`;
    tops = [...list.children].map((c) => (c as HTMLElement).offsetTop);
  };

  const last = VIEWS.length - 1;
  const rest = VIEWS.map((_, i) => i / last);
  const stepsAt = (y: number) => {
    let i = 0;
    while (i < tops.length - 1 && y >= tops[i + 1]!) i++;
    const from = tops[i] ?? 0;
    const to = tops[i + 1] ?? from + window.innerHeight;
    return Math.min(last, i + Math.max(0, y - from) / Math.max(1, to - from));
  };

  const hand = new Hand(() => 250);
  hand.hold(el, (e) => onStage(e, cv, columns.matches));
  let seen = 0;
  let step = -1;
  let raf = 0;
  let before = performance.now();
  let slow = 0;
  let fine = 0;
  const born = before;

  const aim = (at: number, age: number, turned: number) => {
    const f = filmAt(rest, at) * last;
    const i = Math.min(last - 1, Math.floor(f));
    const a = VIEWS[i]!;
    const b = VIEWS[i + 1]!;
    const t = f - i;
    const mix = (x: number, y: number) => x + (y - x) * t;
    const two = columns.matches;
    const w = cv.clientWidth;
    const h = cv.clientHeight;
    // The part of the window the machine may use, and where its middle is.
    const share = two ? 0.52 : 0.94;
    const half = Math.tan((LENS * Math.PI) / 360);
    engine.shoot({
      at: [mix(a.at[0], b.at[0]), mix(a.at[1], b.at[1]), mix(a.at[2], b.at[2])],
      dist: Math.max(mix(a.tall, b.tall) / 2 / half / 0.94, mix(a.wide, b.wide) / 2 / (half * (w / h) * share)),
      yaw: ((mix(a.turn, b.turn) + 4 * Math.sin(age * 0.23)) * Math.PI) / 180 - turned,
      up: (mix(a.up, b.up) * Math.PI) / 180,
      w,
      h,
      mid: two ? 0.71 : 0.5,
    });
  };

  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const box = el.getBoundingClientRect();
    const took = Math.min(100, now - before);
    before = now;
    if (box.bottom < 0 || box.top > window.innerHeight || document.hidden) return;

    // A machine that cannot keep up gets fewer pixels, not fewer frames.
    slow = took > 26 ? slow + 1 : Math.max(0, slow - 0.5);
    // It is given them back once it has kept up for a while, twice at most.
    fine = took > 20 ? 0 : fine + took;
    if (slow > 40 && ratio > 1) {
      ratio = Math.max(1, ratio * 0.75);
      slow = 0;
      size();
    } else if (fine > 8000 && ratio < best && tries < 2) {
      ratio = best;
      tries++;
      fine = 0;
      size();
    }

    const at = stepsAt(cv.getBoundingClientRect().top - box.top);
    seen += (at - seen) * Math.min(1, took * 0.009);
    hand.turn(now);
    const turned = hand.pull * ROUND;
    engine.pass(took);
    aim(seen, (now - born) / 1000, turned + leanNow(now).tip * 0.5);

    [...list.children].forEach((c, i) => {
      const off = Math.max(0, Math.abs(at - i) - 0.24);
      (c as HTMLElement).style.setProperty("--here", Math.max(0, 1 - off * 5).toFixed(2));
    });
    const s = Math.min(last, Math.floor(at + 0.5));
    if (s !== step) {
      step = s;
      el.className = `stage ground ground-${grounds[s]}`;
      for (const c of list.children) c.className = c.className.replace(/ground-\w+/, `ground-${grounds[s]}`);
      el.dataset.step = String(s);
    }
    if (!el.dataset.live) {
      el.dataset.live = "yes";
      size();
    }
    el.dataset.refused = String(run.refused);
    el.dataset.turned = turned.toFixed(2);
  };

  const lost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(raf);
    delete el.dataset.live;
  };
  cv.addEventListener("webglcontextlost", lost);

  const ro = new ResizeObserver(size);
  ro.observe(cv);
  ro.observe(list);
  raf = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
    hand.close();
    cv.removeEventListener("webglcontextlost", lost);
    engine.close();
    delete el.dataset.live;
  };
}
