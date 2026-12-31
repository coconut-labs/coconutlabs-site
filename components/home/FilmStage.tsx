"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { TWO_COLUMNS } from "@/lib/stage-query";
import { between, type Film, frameAt, loadOrder, pulled, restingAt } from "@/lib/film";
import { Spinner } from "@/lib/spin";
import { Hand, leanNow, onStage, still } from "@/lib/turn";

/* The film, held in the window while the steps scroll over it.

   It is played at one size, and wherever it stops the same frame is fetched at
   twice that. Where a step is about one thing, the pointer and a drag turn that
   thing (lib/spin.ts); at the others a drag plays the film a little way and back.
   Nothing moves by itself.

   Compressed files stay in memory; decoded pictures are kept only for the
   frames around the one on screen, because 96 of them would be most of a
   gigabyte. Until its own frame is decoded the nearest one is shown.

   Without script, or with reduced motion, there is no film: every step shows
   its own still, which is in the markup (Step.tsx). */

const KEEP = 6;

function nearest(have: Iterable<number>, want: number): number | null {
  let best: number | null = null;
  for (const n of have) if (best === null || Math.abs(n - want) < Math.abs(best - want)) best = n;
  return best;
}

export function FilmStage({ film: reel, grounds, children }: { film: Film; grounds: string[]; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const steps = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    const cv = canvas.current;
    const list = steps.current;
    const ctx = cv?.getContext("2d");
    // A reader who asked for less motion or less data gets the stills.
    if (!el || !cv || !list || !ctx || still()) return;
    const columns = window.matchMedia(TWO_COLUMNS);
    const hand = new Hand(() => cv.clientWidth * (columns.matches ? 0.3 : 0.6));
    hand.hold(el, (e) => onStage(e, cv, columns.matches));

    const last = reel.rest.length - 1;
    const small = Math.min(window.innerWidth, window.innerHeight) < 700;
    const src = (width: number, n: number) => `${reel.dir}/${width}/${String(n).padStart(3, "0")}.avif`;
    const opens = reel.steps.map((p) => p.opens);
    const files = new Map<number, Blob>();
    const decoded = new Map<number, ImageBitmap>();
    const busy = new Set<number>();
    const stop = new AbortController();
    let film = 0;
    let shown = "";
    let moved = 0;
    let spun = false;
    let step = -1;
    let raf = 0;
    let dirty = true;
    let tops: number[] = [];
    /* What is on screen when it stops. One at a time, each is a big picture. */
    let held: { n: number; bmp: ImageBitmap } | null = null;
    let holding = false;
    let spinner: { step: number; it: Spinner } | null = null;

    const decode = (n: number) => {
      const file = files.get(n);
      if (!file || decoded.has(n) || busy.has(n)) return;
      busy.add(n);
      createImageBitmap(file)
        .then((bmp) => {
          busy.delete(n);
          if (stop.signal.aborted) return bmp.close();
          decoded.set(n, bmp);
          dirty = true;
          // Only now is there something to show in place of the stills.
          if (!el.dataset.live) {
            el.dataset.live = "yes";
            size();
            raf = requestAnimationFrame(tick);
          }
        })
        .catch(() => {
          // A browser that cannot decode the first one cannot decode the rest.
          if (!el.dataset.live) stop.abort();
        });
    };

    const size = () => {
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      const w = Math.round(cv.clientWidth * dpr);
      const h = Math.round(cv.clientHeight * dpr);
      if (cv.width !== w || cv.height !== h) {
        cv.width = w;
        cv.height = h;
        dirty = true;
      }
      tops = [...list.children].map((c) => (c as HTMLElement).offsetTop);
    };

    // Scroll in steps. Text is not the same length in each, so neither are they.
    const stepsAt = (y: number) => {
      let i = 0;
      while (i < tops.length - 1 && y >= tops[i + 1]!) i++;
      const from = tops[i] ?? 0;
      const to = tops[i + 1] ?? from + window.innerHeight;
      return Math.min(last, i + Math.max(0, y - from) / Math.max(1, to - from));
    };

    const hold = async (n: number) => {
      holding = true;
      try {
        const r = await fetch(src(reel.hold, n), { signal: stop.signal });
        if (!r.ok) return;
        const bmp = await createImageBitmap(await r.blob());
        if (stop.signal.aborted) return bmp.close();
        held?.bmp.close();
        held = { n, bmp };
        dirty = true;
      } catch {
        /* the one it was played in stays */
      } finally {
        holding = false;
      }
    };

    /** `turn` is null where the film is not at rest. */
    const draw = (n: number, turn: number | null) => {
      const bmp = held?.n === n ? held.bmp : decoded.get(n);
      if (!bmp) return;
      const { width: w, height: h } = cv;
      ctx.clearRect(0, 0, w, h);
      const put = (x: number, y: number, fw: number, fh: number) => {
        const across = reel.crop[1] * fw;
        // Facing front the film has the same picture, so only a sharper one will do.
        const least = turn === 0 ? reel.crop[1] * bmp.width : 0;
        const from = turn === null || !spinner ? 0 : spinner.it.paint(ctx, turn, x + reel.crop[0] * fw, y, across, least);
        if (!from) ctx.drawImage(bmp, x, y, fw, fh);
        spun = from > 0;
        el.dataset.sharp = from ? `${from}/${Math.round(across)}` : `${bmp.width}/${Math.round(fw)}`;
      };
      ctx.imageSmoothingQuality = "high";
      if (columns.matches) {
        // The whole frame, filling the window: the copy side of it is empty.
        const [up, size] = between(reel.wide, n / (reel.frames - 1));
        const k = Math.max(w / bmp.width, h / bmp.height) * size;
        put((w - bmp.width * k) / 2, (h - bmp.height * k) / 2 - up * h, bmp.width * k, bmp.height * k);
      } else {
        // A phone: the object, centred, as large as the panel allows.
        const [cx, width] = between(reel.phone, n / (reel.frames - 1));
        const k = Math.min((h / bmp.height) * 1.02, (w * 0.94) / (width * bmp.width));
        const [x, y, fw, fh] = [w / 2 - cx * bmp.width * k, h / 2 - (bmp.height / 2) * k, bmp.width * k, bmp.height * k];
        put(x, y, fw, fh);
        // The film's own edge can fall inside the panel, and a layer on its way
        // out would be cut there with a straight line.
        ctx.globalCompositeOperation = "destination-in";
        for (const [x1, y1] of [
          [fw, 0],
          [0, fh],
        ] as const) {
          const soft = ctx.createLinearGradient(x, y, x + x1, y + y1);
          soft.addColorStop(0, "transparent");
          soft.addColorStop(0.05, "#000");
          soft.addColorStop(0.95, "#000");
          soft.addColorStop(1, "transparent");
          ctx.fillStyle = soft;
          ctx.fillRect(0, 0, w, h);
        }
        ctx.globalCompositeOperation = "source-over";
      }
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const box = el.getBoundingClientRect();
      if (box.bottom < 0 || box.top > window.innerHeight) return;
      const at = stepsAt(cv.getBoundingClientRect().top - box.top);

      const here = Math.round(at);
      const rests = restingAt(at);
      hand.turn(now);
      const { tip } = leanNow(now);
      const pull = hand.pull;
      const { spin, opens: opened } = reel.steps[here]!;
      // Laid out, all of it moves with the pointer the only way it can.
      const lean = spin ? 0 : tip * 0.045 * Math.max(0, 1 - Math.abs(pull) * 5);
      const want = pulled(reel.rest, opens, at, pull) + lean;
      const speed = Math.abs(want - film) * (reel.frames - 1);
      film += (want - film) * 0.16;
      const n = frameAt(reel.frames, film);

      for (let d = 0; d <= KEEP; d++) {
        decode(n + d);
        if (d) decode(n - d);
      }
      for (const [k, bmp] of decoded) {
        if (Math.abs(k - n) > KEEP * 2 && decoded.size > KEEP) {
          bmp.close();
          decoded.delete(k);
        }
      }
      const pick = held?.n === n ? n : nearest(decoded.keys(), n);
      // On its resting frame the thing can turn: a drag there, or only the pointer.
      const facing = spin && spinner?.step === here && rests > 0 && n === frameAt(reel.frames, reel.rest[here]!);
      const free = opened === undefined ? 1 : Math.max(0, 1 - Math.abs(pull) * 8);
      const turn = facing ? Math.min(1, Math.max(-1, tip * 0.7 + (opened === undefined ? pull : 0))) * rests * free : null;
      const state = `${pick} ${turn?.toFixed(4)} ${spinner?.it.version} ${held?.n === pick}`;
      if (pick !== null && (state !== shown || dirty)) {
        shown = state;
        dirty = false;
        draw(pick, turn);
        el.dataset.turned = (turn ?? 0).toFixed(3);
        el.dataset.film = String(pick);
      } else if (pick === null) {
        const any = nearest(files.keys(), n);
        if (any !== null) decode(any);
      }

      // It has stopped: the same frame at full size, unless the thing in it is
      // being shown at that size already, or is about to be.
      if (speed > 0.6) moved = now;
      if (!holding && held?.n !== n && !spun && now - moved > (facing ? 1200 : 80) && cv.width > reel.play * 0.7) hold(n).catch(() => {});

      // Between two steps things cross the words, so the words step back.
      [...list.children].forEach((c, i) => {
        const off = Math.max(0, Math.abs(at - i) - 0.24);
        (c as HTMLElement).style.setProperty("--here", String(Math.max(0, 1 - off * 5).toFixed(2)));
      });

      const s = Math.min(last, Math.floor(at + 0.5));
      if (s !== step) {
        step = s;
        el.className = `stage ground ground-${grounds[s]}`;
        // The words take the colours of the ground they are on, which between
        // two steps is not always their own.
        for (const c of list.children) c.className = c.className.replace(/ground-\w+/, `ground-${grounds[s]}`);
        el.dataset.step = String(s);
        spinner?.it.close();
        const to = reel.steps[s]!.spin;
        spinner = to ? { step: s, it: new Spinner(to, () => (dirty = true)) } : null;
      }
    };

    // At first one frame in four and the ones up to where it first rests. The rest is
    // only worth sending to somebody who scrolls.
    // A small screen gets every other frame.
    const order = loadOrder(reel.frames).filter((n) => !small || n % 2 === 0 || n === reel.frames - 1 || reel.rest.some((r) => frameAt(reel.frames, r) === n));
    const early = frameAt(reel.frames, reel.rest[0]!);
    const first = order.filter((n) => n % 4 === 0 || n <= early || n === reel.frames - 1);
    const later = order.filter((n) => !first.includes(n));
    const pull = async (queue: number[]) => {
      while (queue.length && !stop.signal.aborted) {
        const n = queue.shift()!;
        try {
          const r = await fetch(src(reel.play, n), { signal: stop.signal });
          if (r.ok) files.set(n, await r.blob());
        } catch {
          /* a missing frame is covered by its neighbour */
        }
        if (n === 0) decode(0);
      }
    };
    const pullAll = (queue: number[], wide: number) => {
      for (let i = 0; i < wide; i++) pull(queue).catch(() => {});
    };
    pullAll(first, 4);
    const wake = () => pullAll(later, 6);
    window.addEventListener("scroll", wake, { once: true, passive: true });
    el.addEventListener("pointerdown", wake, { once: true });

    const ro = new ResizeObserver(size);
    ro.observe(cv);
    ro.observe(list);
    return () => {
      stop.abort();
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", wake);
      el.removeEventListener("pointerdown", wake);
      hand.close();
      ro.disconnect();
      for (const bmp of decoded.values()) bmp.close();
      held?.bmp.close();
      spinner?.it.close();
    };
  }, [reel, grounds]);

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
