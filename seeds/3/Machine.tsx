"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { filmAt } from "@/lib/film";
import { TWO_COLUMNS } from "@/lib/stage-query";
import { limitIsOn } from "./limit";
import { HEAVY, Run, type TrackFile } from "./run";

/* The marble machine, live: the model from scripts/brand/seed3/machine.py, and
   the marbles from run.ts, in one canvas held behind the words.

   three.js is loaded here and nowhere else, after the page is up. If it cannot
   run, or the reader wants less motion or less data, the stills stay. */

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

export function Machine({ grounds, children }: { grounds: string[]; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const steps = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    const cv = canvas.current;
    const list = steps.current;
    if (!el || !cv || !list) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;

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
  const [T, { GLTFLoader }, { RoomEnvironment }, track] = await Promise.all([
    import("three"),
    import("three/examples/jsm/loaders/GLTFLoader.js"),
    import("three/examples/jsm/environments/RoomEnvironment.js"),
    fetch("/seeds/3/track.json").then((r) => {
      if (!r.ok) throw new Error("no track");
      return r.json() as Promise<TrackFile>;
    }),
  ]);
  const model = await new GLTFLoader().loadAsync("/seeds/3/machine.glb");
  if (gone()) return () => {};

  const phone = Math.min(window.innerWidth, window.innerHeight) < 700;
  const gl = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: "high-performance" });
  gl.toneMapping = T.NeutralToneMapping;
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene();
  const pm = new T.PMREMGenerator(gl);
  const room = new RoomEnvironment();
  scene.environment = pm.fromScene(room, 0.03).texture;
  pm.dispose();
  const cam = new T.PerspectiveCamera(24, 1, 1, 120);

  const sun = new T.DirectionalLight("#ffffff", 2.4);
  sun.position.set(-5, 14, 9);
  sun.target.position.set(0, 4, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(phone ? 1024 : 2048);
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 7, bottom: -7, near: 1, far: 34 });
  scene.add(sun, sun.target);
  // Without these, anything thin and upright is a black line.
  const sky = new T.HemisphereLight("#ffffff", "#aab6ff", 1);
  const front = new T.DirectionalLight("#ffffff", 1);
  front.position.set(3, 4, 14);
  scene.add(sky, front);
  // With the lights out: a little light where the marbles gather.
  const lamps = [
    [1.6, 7.2, 1.2, "#ffe0a6"],
    [2.6, 6, 1.6, "#ffe6bd"],
    [0.2, 2.6, 1.4, "#ffdcae"],
    [-0.5, 0.9, 1.6, "#ffe0a6"],
  ].map(([x, y, z, c]) => {
    const l = new T.PointLight(c as string, 0, 5, 1.6);
    l.position.set(x as number, y as number, z as number);
    scene.add(l);
    return l;
  });

  const parts: Record<string, import("three").Object3D> = {};
  const paints = new Set<import("three").MeshStandardMaterial>();
  model.scene.traverse((o) => {
    const mesh = o as import("three").Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = mesh.receiveShadow = true;
    paints.add(mesh.material as import("three").MeshStandardMaterial);
    for (const n of ["drum", "gate", "wheel1", "wheel2"]) if (mesh.name === n || mesh.parent?.name === n) parts[n] = mesh;
  });
  scene.add(model.scene);

  const run = new Run(track);
  run.limit = limitIsOn();
  run.warm(80);

  const ball = new T.SphereGeometry(track.r, phone ? 20 : 32, phone ? 14 : 22);
  const coats = [
    { color: "#ffc400", glow: "#ffb400" },
    { color: "#ff3d1f", glow: "#ff2408" },
  ].map(({ color, glow }) => new T.MeshPhysicalMaterial({ color, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.06, emissive: glow, emissiveIntensity: 0 }));
  const MOST = 160;
  const balls = coats.map((m) => {
    const i = new T.InstancedMesh(ball, m, MOST);
    i.castShadow = i.receiveShadow = true;
    i.frustumCulled = false;
    scene.add(i);
    return i;
  });
  // The refused ones that are already in the bin.
  const inBin = Array.from({ length: 11 }, (_, i) => {
    const a = i * 2.4;
    const q = i > 7 ? 0.1 : 0.26;
    return new T.Vector3(track.bin[0]! + q * Math.cos(a), track.bin[1]! - 0.16 + (i > 7 ? 0.14 : (i % 3) * 0.05), track.bin[2]! + q * Math.sin(a));
  });

  const oddOnes = [
    new T.BoxGeometry(0.26, 0.26, 0.26),
    new T.CylinderGeometry(0.1, 0.17, 0.24, 5),
    new T.TetrahedronGeometry(0.2),
  ];
  const oddPaint = ["#17c08a", "#ff9cc2", "#e9eeff"].map((color) => new T.MeshStandardMaterial({ color, roughness: 0.5, flatShading: true }));
  const odd = run.shapes.map(() => {
    const m = new T.Mesh(oddOnes[0], oddPaint[0]);
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
    return m;
  });

  // Halo round each marble in the dark.
  const dot = document.createElement("canvas");
  dot.width = dot.height = 64;
  const d2 = dot.getContext("2d")!;
  const g = d2.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,0.55)");
  g.addColorStop(0.35, "rgba(255,255,255,0.16)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  d2.fillStyle = g;
  d2.fillRect(0, 0, 64, 64);
  const haloAt = new Float32Array(MOST * 3);
  const haloIn = new Float32Array(MOST * 3);
  const halo = new T.BufferGeometry();
  halo.setAttribute("position", new T.BufferAttribute(haloAt, 3));
  halo.setAttribute("color", new T.BufferAttribute(haloIn, 3));
  const haloPaint = new T.PointsMaterial({
    // three.js sizes points as if the lens were 90 degrees wide.
    size: 1.05 / Math.tan((cam.fov * Math.PI) / 360), map: new T.CanvasTexture(dot), vertexColors: true, transparent: true, depthWrite: false, opacity: 0, toneMapped: false,
    blending: T.AdditiveBlending,
  });
  const halos = new T.Points(halo, haloPaint);
  halos.frustumCulled = false;
  scene.add(halos);

  const columns = window.matchMedia(TWO_COLUMNS);
  let tops: number[] = [];
  let ratio = Math.min(phone ? 2 : 1.75, window.devicePixelRatio || 1);
  const size = () => {
    const w = cv.clientWidth;
    const h = cv.clientHeight;
    if (!w || !h) return;
    gl.setPixelRatio(ratio);
    gl.setSize(w, h, false);
    cam.aspect = w / h;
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

  const dark = () => document.documentElement.dataset.theme === "dark";
  let night = dark() ? 1 : 0;
  let seen = 0;
  let twist = 0;
  let grab: { x: number; from: number } | null = null;
  let step = -1;
  let raf = 0;
  let before = performance.now();
  let owed = 0;
  let slow = 0;
  const born = before;
  const p = { x: 0, y: 0, z: 0 };
  const mat = new T.Matrix4();
  const look = new T.Vector3();
  const tint = [new T.Color("#ffb100"), new T.Color("#ff4a26")];

  const light = () => {
    scene.environmentIntensity = 0.62 * (1 - night) + 0.045 * night;
    sun.intensity = 2 * (1 - night) + 0.1 * night;
    sky.intensity = 0.75 * (1 - night) + 0.05 * night;
    front.intensity = 0.8 * (1 - night) + 0.03 * night;
    for (const l of lamps) l.intensity = 3.4 * night;
    for (const c of coats) c.emissiveIntensity = 0.12 + 0.6 * night;
    haloPaint.opacity = 0.85 * night;
  };

  const draw = () => {
    const n = [0, 0];
    let k = 0;
    const put = (kind: number, x: number, y: number, z: number, s: number) => {
      if (n[kind]! >= MOST || k >= MOST) return;
      mat.makeScale(s, s, s).setPosition(x, y, z);
      balls[kind]!.setMatrixAt(n[kind]!++, mat);
      haloAt.set([x, y, z], k * 3);
      const c = tint[kind]!;
      haloIn.set([c.r * s, c.g * s, c.b * s], k * 3);
      k++;
    };
    for (const m of run.marbles) {
      run.place(m, p);
      if (m.size > 0.01) put(m.kind, p.x, p.y, p.z, m.size);
    }
    for (const b of inBin) put(HEAVY, b.x, b.y, b.z, 1);
    balls.forEach((b, i) => {
      b.count = n[i]!;
      b.instanceMatrix.needsUpdate = true;
    });
    halo.setDrawRange(0, k);
    halo.attributes.position!.needsUpdate = halo.attributes.color!.needsUpdate = true;

    run.shapes.forEach((o, i) => {
      const m = odd[i]!;
      const end = run.length("in");
      m.visible = o.s > 0;
      run.at("in", Math.max(0, o.s), p);
      m.position.set(p.x, p.y + 0.02, p.z);
      m.rotation.set(0, o.turn, -0.42);
      m.geometry = oddOnes[o.kind]!;
      m.material = oddPaint[o.kind]!;
      m.scale.setScalar(Math.min(1, Math.max(0.01, Math.min(o.s / 0.2, (end - o.s) / 0.2 + 0.3))));
    });
    if (parts.drum) parts.drum.rotation.z = -run.drum;
    if (parts.wheel1) parts.wheel1.rotation.z = -run.wheel1;
    if (parts.wheel2) parts.wheel2.rotation.z = -run.wheel2;
    if (parts.gate) parts.gate.rotation.y = (-Math.PI / 2) * run.gate;
  };

  const aim = (at: number, age: number) => {
    const f = filmAt(rest, at) * last;
    const i = Math.min(last - 1, Math.floor(f));
    const a = VIEWS[i]!;
    const b = VIEWS[i + 1]!;
    const t = f - i;
    const mix = (x: number, y: number) => x + (y - x) * t;
    look.set(mix(a.at[0], b.at[0]), mix(a.at[1], b.at[1]), mix(a.at[2], b.at[2]));
    const two = columns.matches;
    // The part of the window the machine may use, and where its middle is.
    const share = two ? 0.52 : 0.94;
    const mid = two ? 0.71 : 0.5;
    const half = Math.tan((cam.fov * Math.PI) / 360);
    const dist = Math.max(mix(a.tall, b.tall) / 2 / half / 0.94, mix(a.wide, b.wide) / 2 / (half * cam.aspect * share));
    const yaw = ((mix(a.turn, b.turn) + 4 * Math.sin(age * 0.23)) * Math.PI) / 180 + twist;
    const up = (mix(a.up, b.up) * Math.PI) / 180;
    cam.position.set(look.x + Math.sin(yaw) * Math.cos(up) * dist, look.y + Math.sin(up) * dist, look.z + Math.cos(yaw) * Math.cos(up) * dist);
    cam.lookAt(look);
    const w = cv.clientWidth;
    const h = cv.clientHeight;
    cam.setViewOffset(w, h, (0.5 - mid) * w, 0, w, h);
  };

  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const box = el.getBoundingClientRect();
    const took = Math.min(100, now - before);
    before = now;
    if (box.bottom < 0 || box.top > window.innerHeight || document.hidden) return;

    // A machine that cannot keep up gets fewer pixels, not fewer frames.
    slow = took > 26 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 40 && ratio > 0.8) {
      ratio = Math.max(0.75, ratio * 0.75);
      slow = 0;
      size();
    }

    const at = stepsAt(cv.getBoundingClientRect().top - box.top);
    seen += (at - seen) * Math.min(1, took * 0.009);
    if (!grab) twist *= Math.exp(-took * 0.0035);

    const goal = dark() ? 1 : 0;
    if (night !== goal) {
      night = goal > night ? Math.min(1, night + took / 700) : Math.max(0, night - took / 700);
      light();
    }

    run.limit = limitIsOn();
    owed += took / 1000;
    for (let i = 0; owed >= 1 / 120 && i < 14; i++) {
      run.step(1 / 120);
      owed -= 1 / 120;
    }
    if (owed > 0.1) owed = 0;

    draw();
    aim(seen, (now - born) / 1000);
    gl.render(scene, cam);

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
    el.dataset.turned = twist.toFixed(2);
  };

  // Drag to turn it. Only on the machine's side, so text can still be selected.
  const down = (e: PointerEvent) => {
    if ((e.target as Element).closest("a, button, input, label")) return;
    const b = cv.getBoundingClientRect();
    const inside = columns.matches ? e.clientX > b.left + b.width * 0.46 : e.clientY < b.bottom;
    if (!inside || (e.pointerType === "mouse" && e.button !== 0)) return;
    grab = { x: e.clientX, from: twist };
    if (e.pointerType === "mouse") e.preventDefault();
  };
  const drag = (e: PointerEvent) => {
    if (grab) twist = Math.max(-1.5, Math.min(1.5, grab.from - (e.clientX - grab.x) * 0.006));
  };
  const up = () => {
    grab = null;
  };
  el.addEventListener("pointerdown", down);
  window.addEventListener("pointermove", drag);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", up);
  const lost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(raf);
    delete el.dataset.live;
  };
  cv.addEventListener("webglcontextlost", lost);

  const ro = new ResizeObserver(size);
  ro.observe(cv);
  ro.observe(list);
  light();
  raf = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
    el.removeEventListener("pointerdown", down);
    window.removeEventListener("pointermove", drag);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", up);
    cv.removeEventListener("webglcontextlost", lost);
    room.dispose();
    ball.dispose();
    halo.dispose();
    for (const o of oddOnes) o.dispose();
    for (const m of [...coats, ...oddPaint, ...paints, haloPaint]) m.dispose();
    scene.environment?.dispose();
    gl.dispose();
    delete el.dataset.live;
  };
}
