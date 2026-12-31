"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { TWO_COLUMNS } from "@/lib/stage-query";
import { between, type Film, filmAt, frameAt, loadOrder } from "@/lib/film";

/* The film, held in the window while the steps scroll over it.

   Compressed files stay in memory; decoded pictures are kept only for the
   frames around the one on screen, because 96 of them at full size would be
   half a gigabyte. Until its own frame is decoded the nearest one is shown.

   Without script, or with reduced motion, there is no film: every step shows
   its own still, which is in the markup (Step.tsx). */

const KEEP = 9;

function nearest(have: Iterable<number>, want: number): number | null {
  let best: number | null = null;
  for (const n of have) if (best === null || Math.abs(n - want) < Math.abs(best - want)) best = n;
  return best;
}

export function FilmStage({
  film: reel,
  grounds,
  idle: turn,
  children,
}: {
  film: Film;
  grounds: string[];
  /** The part of the film played back and forth while nobody has scrolled. */
  idle: readonly [number, number];
  children: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const steps = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    const cv = canvas.current;
    const list = steps.current;
    const ctx = cv?.getContext("2d");
    if (!el || !cv || !list || !ctx) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // A reader who asked for less data gets the stills.
    if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
    const columns = window.matchMedia(TWO_COLUMNS);

    const last = reel.rest.length - 1;
    const small = Math.min(window.innerWidth, window.innerHeight) < 700;
    const src = (n: number) => `${reel.dir}/${small ? "s" : "l"}/${String(n).padStart(3, "0")}.avif`;
    const files = new Map<number, Blob>();
    const decoded = new Map<number, ImageBitmap>();
    const busy = new Set<number>();
    const stop = new AbortController();
    let film = 0;
    let shown = -1;
    let step = -1;
    let raf = 0;
    let dirty = true;
    let tops: number[] = [];
    const born = performance.now();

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
      const dpr = Math.min(2, window.devicePixelRatio || 1);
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

    const draw = (n: number) => {
      const bmp = decoded.get(n);
      if (!bmp) return;
      const { width: w, height: h } = cv;
      ctx.clearRect(0, 0, w, h);
      ctx.imageSmoothingQuality = "high";
      if (columns.matches) {
        // The whole frame, filling the window: the copy side of it is empty.
        const [up, size] = between(reel.wide, n / (reel.frames - 1));
        const k = Math.max(w / bmp.width, h / bmp.height) * size;
        ctx.drawImage(bmp, (w - bmp.width * k) / 2, (h - bmp.height * k) / 2 - up * h, bmp.width * k, bmp.height * k);
      } else {
        // A phone: the object, centred, as large as the panel allows.
        const [cx, width] = between(reel.phone, n / (reel.frames - 1));
        const k = Math.min((h / bmp.height) * 1.02, (w * 0.94) / (width * bmp.width));
        const [x, y, fw, fh] = [w / 2 - cx * bmp.width * k, h / 2 - (bmp.height / 2) * k, bmp.width * k, bmp.height * k];
        ctx.drawImage(bmp, x, y, fw, fh);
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

      // Untouched, it moves a little by itself.
      const idle = Math.max(0, 1 - at * 6);
      const age = (now - born) / 1000;
      const turning = turn[0] + (turn[1] - turn[0]) * (0.5 + 0.5 * Math.sin(age * 0.55 - 1.4));
      const want = filmAt(reel.rest, at) * (1 - idle) + turning * idle;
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
      const pick = nearest(decoded.keys(), n);
      if (pick !== null && (pick !== shown || dirty)) {
        shown = pick;
        dirty = false;
        draw(pick);
        el.dataset.film = String(pick);
      } else if (pick === null) {
        const any = nearest(files.keys(), n);
        if (any !== null) decode(any);
      }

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
      }
    };

    // At first one frame in four and the part that plays untouched. The rest is
    // only worth sending to somebody who scrolls.
    const order = loadOrder(reel.frames);
    const early = Math.ceil(turn[1] * (reel.frames - 1));
    const first = order.filter((n) => n % 4 === 0 || n <= early || n === reel.frames - 1);
    const later = order.filter((n) => !first.includes(n));
    const pull = async (queue: number[]) => {
      while (queue.length && !stop.signal.aborted) {
        const n = queue.shift()!;
        try {
          const r = await fetch(src(n), { signal: stop.signal });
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

    const ro = new ResizeObserver(size);
    ro.observe(cv);
    ro.observe(list);
    return () => {
      stop.abort();
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", wake);
      ro.disconnect();
      for (const bmp of decoded.values()) bmp.close();
    };
  }, [reel, grounds, turn]);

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
