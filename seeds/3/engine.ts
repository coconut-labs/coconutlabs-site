import { drawsInSoftware } from "@/lib/gpu";
import { limitIsOn } from "./limit";
import { HEAVY, Run, type TrackFile } from "./run";

/* The marble machine: the model from scripts/brand/seed3/machine.py, and the
   marbles from run.ts, drawn from wherever it is asked. The home page has one,
   and so has any page with a round window onto it.

   three.js is loaded here and nowhere else, after the page is up. */

export type Shot = {
  /** What it looks at, how far off, how far round and how far up. */
  at: readonly [number, number, number];
  dist: number;
  yaw: number;
  up: number;
  /** Size in CSS pixels, and where across it the thing looked at should be. */
  w: number;
  h: number;
  mid?: number;
};

export type Engine = Awaited<ReturnType<typeof openEngine>>;

/** Degrees the lens sees, top to bottom. */
export const LENS = 24;

export async function openEngine(cv: HTMLCanvasElement) {
  const [T, { GLTFLoader }, { MeshoptDecoder }, { RoomEnvironment }, track] = await Promise.all([
    import("three"),
    import("three/examples/jsm/loaders/GLTFLoader.js"),
    import("three/examples/jsm/libs/meshopt_decoder.module.js"),
    import("three/examples/jsm/environments/RoomEnvironment.js"),
    fetch("/seeds/3/track.json").then((r) => {
      if (!r.ok) throw new Error("no track");
      return r.json() as Promise<TrackFile>;
    }),
  ]);
  const model = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync("/seeds/3/machine.glb");

  const phone = Math.min(window.innerWidth, window.innerHeight) < 700;
  // Without a graphics card this is a slide show, and the stills are better.
  const gl = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: "high-performance", failIfMajorPerformanceCaveat: true });
  if (drawsInSoftware(gl.getContext())) {
    gl.dispose();
    throw new Error("no graphics card");
  }
  gl.toneMapping = T.NeutralToneMapping;
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene();
  const pm = new T.PMREMGenerator(gl);
  const room = new RoomEnvironment();
  scene.environment = pm.fromScene(room, 0.03).texture;
  pm.dispose();
  const cam = new T.PerspectiveCamera(LENS, 1, 1, 120);

  const sun = new T.DirectionalLight("#ffffff", 2.4);
  sun.position.set(-5, 14, 9);
  sun.target.position.set(0, 4, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(phone ? 1024 : 4096);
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
  });
  scene.add(model.scene);
  // What turns, turns whole and about its own axle. The packed file keeps neither:
  // a wheel is one mesh per paint, and each mesh starts at its own middle.
  scene.updateMatrixWorld(true);
  for (const [n, at] of Object.entries(track.pivots)) {
    const thing = model.scene.children.find((o) => o.name === n);
    if (!thing) throw new Error(`no ${n}`);
    const axle = (parts[n] = new T.Group());
    axle.position.fromArray(at);
    scene.add(axle);
    axle.updateMatrixWorld();
    axle.attach(thing);
  }

  const run = new Run(track);
  run.limit = limitIsOn();
  run.warm(80);

  const ball = new T.SphereGeometry(track.r, phone ? 28 : 48, phone ? 20 : 32);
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

  const dark = () => document.documentElement.dataset.theme === "dark";
  let night = dark() ? 1 : 0;
  let owed = 0;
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

  light();
  // The marbles are in one place for every picture taken of them.
  gl.shadowMap.autoUpdate = false;
  gl.shadowMap.needsUpdate = true;

  return {
    canvas: cv,
    phone,
    run,

    size(w: number, h: number, ratio: number) {
      gl.setPixelRatio(ratio);
      gl.setSize(w, h, false);
    },

    /** Lets `ms` pass in the machine. */
    pass(ms: number) {
      const goal = dark() ? 1 : 0;
      if (night !== goal) {
        night = goal > night ? Math.min(1, night + ms / 700) : Math.max(0, night - ms / 700);
        light();
      }
      run.limit = limitIsOn();
      owed += ms / 1000;
      for (let i = 0; owed >= 1 / 120 && i < 14; i++) {
        run.step(1 / 120);
        owed -= 1 / 120;
      }
      if (owed > 0.1) owed = 0;
      draw();
      gl.shadowMap.needsUpdate = true;
    },

    shoot({ at, dist, yaw, up, w, h, mid = 0.5 }: Shot) {
      look.set(at[0], at[1], at[2]);
      cam.aspect = w / h;
      cam.position.set(look.x + Math.sin(yaw) * Math.cos(up) * dist, look.y + Math.sin(up) * dist, look.z + Math.cos(yaw) * Math.cos(up) * dist);
      cam.lookAt(look);
      cam.setViewOffset(w, h, (0.5 - mid) * w, 0, w, h);
      gl.setViewport(0, 0, w, h);
      gl.render(scene, cam);
    },

    close() {
      room.dispose();
      ball.dispose();
      halo.dispose();
      for (const o of oddOnes) o.dispose();
      for (const m of [...coats, ...oddPaint, ...paints, haloPaint]) m.dispose();
      scene.environment?.dispose();
      gl.dispose();
    },
  };
}
