/* The marbles. No physics engine: each one is a bead on a curve that gravity
   pulls along, that cannot pass the one in front, and that waits for a wheel.
   Queues, gaps and jams come out of that by themselves.

   Nothing here is measured. The rates are chosen so the picture shows what the
   words say, and the page tells the reader so. */

export type TrackFile = {
  r: number;
  seg: Record<string, number[]>;
  wheel1: Wheel;
  wheel2: Wheel;
  tubes: { x: number[]; z: number; low: number };
  bin: number[];
  /** The axles of the parts that turn, by name. */
  pivots: Record<string, [number, number, number]>;
};
type Wheel = { at: number[]; n: number; from: number; to: number };

export const HEAVY = 0;
export const QUIET = 1;

type Marble = { kind: 0 | 1; seg: string; s: number; v: number; tube: number; y: number; size: number };
type Seg = { p: number[]; n: number; step: number; length: number };

const G = 11;
const DRAG = 1.05;
const TAU = Math.PI * 2;
/** Marbles in each counting tube before the lowest one leaves. */
const STACK = [3, 5, 4, 5, 2];

export class Run {
  readonly marbles: Marble[] = [];
  readonly shapes: { s: number; turn: number; kind: number }[] = [];
  /** Turned so far, radians, clockwise as the reader sees it. */
  wheel1 = 0;
  wheel2 = 0;
  drum = 0;
  /** 0 lets a marble through, 1 is swung across the track. */
  gate = 0;
  limit = true;
  refused = 0;
  passed = 0;

  private readonly seg: Record<string, Seg> = {};
  private readonly lanes: Record<string, Marble[]> = {};
  private readonly tubes: Marble[][] = [[], [], [], [], []];
  private tokens = 1;
  private feed = 0;
  private made = 0;
  private counted = 0;
  private turn: 0 | 1 = 0;
  private gateGoal = 0;

  constructor(private readonly t: TrackFile) {
    for (const [name, p] of Object.entries(t.seg)) {
      const n = p.length / 3;
      let length = 0;
      for (let i = 1; i < n; i++) length += Math.hypot(p[i * 3]! - p[i * 3 - 3]!, p[i * 3 + 1]! - p[i * 3 - 2]!, p[i * 3 + 2]! - p[i * 3 - 1]!);
      this.seg[name] = { p, n, step: length / (n - 1), length };
      this.lanes[name] = [];
    }
    for (let i = 0; i < 5; i++) this.shapes.push({ s: i * 0.44, turn: i * 1.7, kind: i % 3 });
  }

  /** Where s along a curve is. */
  at(name: string, s: number, out: { x: number; y: number; z: number }) {
    const g = this.seg[name]!;
    const f = Math.min(g.n - 1.0001, Math.max(0, s / g.step));
    const i = Math.floor(f) * 3;
    const k = f - Math.floor(f);
    out.x = g.p[i]! + (g.p[i + 3]! - g.p[i]!) * k;
    out.y = g.p[i + 1]! + (g.p[i + 4]! - g.p[i + 1]!) * k;
    out.z = g.p[i + 2]! + (g.p[i + 5]! - g.p[i + 2]!) * k;
    return out;
  }

  place(m: Marble, out: { x: number; y: number; z: number }) {
    if (m.tube >= 0) {
      out.x = this.t.tubes.x[m.tube]!;
      out.y = m.y;
      out.z = this.t.tubes.z;
      return out;
    }
    return this.at(m.seg, m.s, out);
  }

  length(name: string) {
    return this.seg[name]!.length;
  }

  private slope(name: string, s: number) {
    const g = this.seg[name]!;
    const i = Math.min(g.n - 2, Math.max(0, Math.floor(s / g.step)));
    return (g.p[i * 3 + 4]! - g.p[i * 3 + 1]!) / g.step;
  }

  private move(m: Marble, to: string, s = 0) {
    this.lanes[m.seg]!.splice(this.lanes[m.seg]!.indexOf(m), 1);
    m.seg = to;
    m.s = s;
    this.lanes[to]!.push(m);
  }

  private remove(m: Marble) {
    const lane = this.lanes[m.seg]!;
    const i = lane.indexOf(m);
    if (i >= 0) lane.splice(i, 1);
    this.marbles.splice(this.marbles.indexOf(m), 1);
  }

  /** Is there space at the start of a curve? */
  private room(name: string) {
    const lane = this.lanes[name]!;
    const last = lane[lane.length - 1];
    return !last || last.s > this.t.r * 2;
  }

  /** Roll everything on one curve. The front one stops at `end` if told to. */
  private roll(name: string, dt: number, open: boolean, leave: (m: Marble) => void) {
    const lane = this.lanes[name]!;
    const end = this.seg[name]!.length;
    let ahead = Number.POSITIVE_INFINITY;
    let speed = 0;
    for (const m of [...lane]) {
      m.v += (-G * this.slope(name, m.s) - DRAG * m.v) * dt;
      if (m.v < 0.25) m.v = 0.25;
      m.s += m.v * dt;
      const stop = Math.min(ahead - this.t.r * 2, open ? Number.POSITIVE_INFINITY : end);
      if (m.s > stop) {
        m.s = Math.max(0, stop);
        m.v = Math.min(m.v, speed * 0.9);
      }
      ahead = m.s;
      speed = m.v;
      if (open && m.s >= end) leave(m);
    }
  }

  /** Turn a wheel and carry what is in it. False when it has to wait. */
  private carry(curves: string[], w: Wheel, by: number, next: (curve: string) => string) {
    const from = (w.from * Math.PI) / 180;
    const arc = ((w.from - w.to) * Math.PI) / 180;
    const riders = curves.flatMap((c) => this.lanes[c]!.map((m) => ({ m, c })));
    for (const { m, c } of riders) {
      const a = (m.s / this.seg[c]!.length) * arc;
      if (a + by >= arc && !this.room(next(c))) return false;
    }
    for (const { m, c } of riders) {
      const a = (m.s / this.seg[c]!.length) * arc + by;
      m.v = (by * 0.86) / 0.016;
      if (a >= arc) {
        this.move(m, next(c));
        m.v = 0.9;
      } else m.s = (a / arc) * this.seg[c]!.length;
    }
    void from;
    return true;
  }

  /** Did a notch come past the way in while the wheel turned from a to b? */
  private notch(w: Wheel, a: number, b: number) {
    const pitch = TAU / w.n;
    // A notch at angle k·pitch when nothing has turned; clockwise takes away.
    const phase = (turned: number) => Math.floor((turned + (w.from * Math.PI) / 180) / pitch);
    return phase(b) !== phase(a);
  }

  step(dt: number) {
    const { r } = this.t;

    // odd shapes down the tray
    const tray = this.seg.in!.length;
    for (const o of this.shapes) {
      o.s += 0.34 * dt;
      if (o.s > tray) {
        o.s -= this.shapes.length * 0.44;
        o.kind = (o.kind + 1) % 3;
      }
    }
    this.drum += 0.9 * dt;

    // marbles out of the drum: a flood of one colour, now and then the other
    this.feed += dt;
    if (this.feed > 0.62 && this.room("a")) {
      this.feed = 0;
      const kind = this.made++ % 6 === 3 ? QUIET : HEAVY;
      const m: Marble = { kind, seg: "a", s: 0, v: 0.8, tube: -1, y: 0, size: 1 };
      this.marbles.push(m);
      this.lanes.a!.push(m);
    }

    // the gate decides a little before the marble gets there
    this.tokens = Math.min(1, this.tokens + 0.5 * dt);
    const first = this.lanes.a![0];
    const near = first && this.seg.a!.length - first.s < 0.75;
    const refuse = Boolean(near && this.limit && first.kind === HEAVY && this.tokens < 1);
    if (near) this.gateGoal = refuse ? 1 : 0;
    this.gate += (this.gateGoal - this.gate) * Math.min(1, 14 * dt);
    this.roll("a", dt, refuse || this.room("b"), (m) => {
      const over = refuse && m === first;
      if (over) this.refused++;
      else {
        this.passed++;
        if (m.kind === HEAVY && this.limit) this.tokens -= 1;
      }
      this.move(m, over ? "r" : "b");
    });
    this.roll("r", dt, true, (m) => this.remove(m));
    for (const m of this.lanes.r!) m.size = Math.min(1, Math.max(0, (this.seg.r!.length - m.s) / 0.3));

    // the big wheel takes one at each notch
    this.roll("b", dt, false, () => {});
    const by1 = (TAU / 8 / 0.92) * dt;
    if (this.carry(["w1"], this.t.wheel1, by1, () => "c")) {
      if (this.notch(this.t.wheel1, this.wheel1, this.wheel1 + by1)) {
        const m = this.lanes.b![0];
        if (m && m.s > this.seg.b!.length - 0.03) this.move(m, "w1");
      }
      this.wheel1 += by1;
    }

    // round the column, then each colour has its own lane
    const head = this.lanes.c![0];
    this.roll("c", dt, !head || this.room(head.kind === HEAVY ? "y" : "q"), (m) => this.move(m, m.kind === HEAVY ? "y" : "q"));
    this.roll("y", dt, false, () => {});
    this.roll("q", dt, false, () => {});

    // the small wheel takes the lanes in turn
    const by2 = (TAU / 6 / 1.25) * dt;
    if (this.carry(["w2y", "w2q"], this.t.wheel2, by2, (c) => (c === "w2y" ? "dy" : "dq"))) {
      if (this.notch(this.t.wheel2, this.wheel2, this.wheel2 + by2)) {
        const ready = (["y", "q"] as const).map((l) => {
          const m = this.lanes[l]![0];
          return m && m.s > this.seg[l]!.length - 0.03 ? m : null;
        });
        const m = ready[this.turn] ?? ready[1 - this.turn];
        if (m) {
          this.turn = m.kind === HEAVY ? 1 : 0;
          this.move(m, m.kind === HEAVY ? "w2y" : "w2q");
        }
      }
      this.wheel2 += by2;
    }

    // over the tubes: each drops into the next one
    for (const lane of ["dy", "dq"]) {
      this.roll(lane, dt, true, (m) => this.drop(m, 4));
      for (const m of [...this.lanes[lane]!]) {
        if (m.tube < 0 && m.y === 0) m.y = -1 - (this.counted++ % 5);
        const goal = -m.y - 1;
        const p = this.at(lane, m.s, { x: 0, y: 0, z: 0 });
        if (p.x <= this.t.tubes.x[goal]! + 0.02 && Math.abs(p.z - this.t.tubes.z) < 0.05) this.drop(m, goal);
      }
    }
    this.tubes.forEach((stack, i) => {
      stack.forEach((m, k) => {
        // The lowest leaves through the base when the tube has enough.
        const leaving = stack.length > STACK[i]! && k === 0;
        const rest = this.t.tubes.low + (stack.length > STACK[i]! ? k - 1 : k) * (r * 2 + 0.005);
        m.v += G * dt;
        m.y = Math.max(rest, m.y - Math.min(m.v, leaving ? 0.9 : 6) * dt);
        if (m.y === rest) m.v = 0;
        if (leaving) m.size = Math.max(0, (m.y - rest) / (r * 2));
      });
      if (stack.length > STACK[i]! && stack[0]!.size < 0.02) this.remove(stack.shift()!);
    });
  }

  private drop(m: Marble, tube: number) {
    const p = this.at(m.seg, m.s, { x: 0, y: 0, z: 0 });
    const lane = this.lanes[m.seg]!;
    lane.splice(lane.indexOf(m), 1);
    m.tube = tube;
    m.y = p.y;
    m.v = 0;
    this.tubes[tube]!.push(m);
  }

  /** Start with the machine already going. */
  warm(seconds: number) {
    for (let t = 0; t < seconds; t += 1 / 60) this.step(1 / 60);
  }
}
