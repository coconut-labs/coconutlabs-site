/* How everything on this site that has a shape answers a reader.

   lean  the pointer's place in the window, and the scroll. One value for the
         whole page, so things that share an edge stay in line.
   pull  how far a thing has been dragged. It springs back when let go.

   turn = lean and pull together, -1 to 1, and each object decides what that is
   in degrees. Nothing here moves by itself: no hand, no motion. */

/** Degrees either way in the rendered turns: render-ring.cjs, coconut.py. */
export const MOST = 30;

const LEAN = 0.5;
const clamp = (n: number) => Math.min(1, Math.max(-1, n));

/** Where a page leans: to the pointer, `x` across the window from 0 to 1, or
    null before there is one, and with the scroll, `y` in windows. A phone has
    no pointer, so there the scroll does more. */
export function leanAt(x: number | null, y: number): { tip: number; wave: number } {
  const wave = Math.sin(y * 2.4);
  return x === null ? { tip: 0, wave: wave * 0.7 } : { tip: clamp((x * 2 - 1) * LEAN), wave: wave * 0.2 };
}

/** One step of the spring that takes a dragged thing home. */
export function settle(at: number, speed: number, ms: number): [number, number] {
  const t = Math.min(0.05, ms / 1000);
  const v = speed + (-70 * at - 11 * speed) * t;
  return [at + v * t, v];
}

export const still = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
  !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;

/* ---- the page's lean ---------------------------------------------------- */

let pointer: number | null = null;
const lean = { tip: 0, wave: 0 };
let leanedAt = 0;
let listeners = 0;
const move = (e: PointerEvent) => {
  // A finger is on its way to a scroll or a drag, and both have their own say.
  if (e.pointerType !== "touch") pointer = e.clientX / window.innerWidth;
};

/** The page's lean in the frame drawn at `now`. Asking twice changes nothing. */
export function leanNow(now: number): Readonly<{ tip: number; wave: number }> {
  const ms = Math.min(100, Math.max(0, now - leanedAt));
  leanedAt = now;
  const want = leanAt(pointer, window.scrollY / window.innerHeight);
  const k = 1 - Math.exp(-ms * 0.007);
  lean.tip += (want.tip - lean.tip) * k;
  lean.wave += (want.wave - lean.wave) * k;
  return lean;
}

/* ---- one thing being held ------------------------------------------------ */

export class Hand {
  pull = 0;
  private speed = 0;
  private at = 0;
  private held: { id: number; x: number; from: number } | null = null;
  private off: (() => void)[] = [];

  /** `reach` is the drag, in pixels, that turns it all the way. */
  constructor(private reach: () => number) {
    if (listeners++ === 0) window.addEventListener("pointermove", move, { passive: true });
    this.off.push(() => {
      if (--listeners === 0) window.removeEventListener("pointermove", move);
    });
    const drag = (e: PointerEvent) => {
      if (this.held?.id !== e.pointerId) return;
      this.pull = clamp(this.held.from + (e.clientX - this.held.x) / Math.max(80, this.reach()));
    };
    const drop = (e: PointerEvent) => {
      if (this.held?.id !== e.pointerId) return;
      this.held = null;
      this.speed = 0;
      delete document.documentElement.dataset.holding;
    };
    window.addEventListener("pointermove", drag);
    window.addEventListener("pointerup", drop);
    window.addEventListener("pointercancel", drop);
    this.off.push(() => {
      window.removeEventListener("pointermove", drag);
      window.removeEventListener("pointerup", drop);
      window.removeEventListener("pointercancel", drop);
      if (this.held) delete document.documentElement.dataset.holding;
    });
  }

  /** Lets `el` be dragged, or the part of it that `inside` says yes to. */
  hold(el: HTMLElement, inside: (e: PointerEvent) => boolean = () => true) {
    const down = (e: PointerEvent) => {
      if (e.button !== 0 || (e.target as Element).closest("a, button, input, label") || !inside(e)) return;
      this.held = { id: e.pointerId, x: e.clientX, from: this.pull };
      document.documentElement.dataset.holding = "";
      // Or a mouse drag selects the text it passes over.
      if (e.pointerType === "mouse") e.preventDefault();
    };
    el.addEventListener("pointerdown", down);
    const off = () => el.removeEventListener("pointerdown", down);
    this.off.push(off);
    return off;
  }

  get holding() {
    return this.held !== null;
  }

  /** The turn in the frame drawn at `now`. Asking twice changes nothing. */
  turn(now: number): number {
    const ms = Math.min(100, Math.max(0, now - this.at));
    this.at = now;
    if (!this.held) {
      [this.pull, this.speed] = settle(this.pull, this.speed, ms);
      if (Math.abs(this.pull) + Math.abs(this.speed) < 0.001) this.pull = this.speed = 0;
    }
    const { tip, wave } = leanNow(now);
    return clamp(tip + wave + this.pull);
  }

  close() {
    for (const f of this.off.splice(0)) f();
  }
}

/* ---- the loop ------------------------------------------------------------ */

type Follower = { el: HTMLElement; hand: Hand; draw: (turn: number) => void; near: boolean; last: number };
const followers = new Set<Follower>();
let raf = 0;

function tick(now: number) {
  raf = requestAnimationFrame(tick);
  for (const f of followers) {
    if (!f.near) continue;
    const t = f.hand.turn(now);
    if (Math.abs(t - f.last) < 0.0005) continue;
    f.last = t;
    f.draw(t);
  }
}

/** Calls `draw` with the turn whenever it changes and `el` is in the window. */
export function follow(el: HTMLElement, hand: Hand, draw: (turn: number) => void): () => void {
  const f: Follower = { el, hand, draw, near: false, last: Number.NaN };
  const io = new IntersectionObserver(([e]) => {
    f.near = !!e?.isIntersecting;
  });
  io.observe(el);
  followers.add(f);
  if (followers.size === 1) raf = requestAnimationFrame(tick);
  return () => {
    io.disconnect();
    followers.delete(f);
    if (followers.size === 0) cancelAnimationFrame(raf);
  };
}

/* Things in one scroll of scenes are one thing cut into materials, so they
   have one hand between them. Anything else has its own. */
let shared: Hand | null = null;
let sharers = 0;

export function handFor(el: HTMLElement): { hand: Hand; done: () => void } {
  const reach = () => el.clientWidth * 0.8;
  if (!el.closest(".scene")) {
    const hand = new Hand(reach);
    return { hand, done: () => hand.close() };
  }
  shared ??= new Hand(reach);
  sharers++;
  return {
    hand: shared,
    done: () => {
      if (--sharers > 0) return;
      shared?.close();
      shared = null;
    },
  };
}

/** On a staged home page the picture can be dragged, and the words selected. */
export function onStage(e: PointerEvent, picture: HTMLElement, columns: boolean): boolean {
  const b = picture.getBoundingClientRect();
  return columns ? e.clientX > b.left + b.width * 0.46 : e.clientY < b.bottom;
}
