"""The seed 2 object: a coconut that cracks and comes apart in layers.

    /Applications/Blender.app/Contents/MacOS/Blender -b -P scripts/brand/seed2/coconut.py -- \
        OUT_DIR WIDTH HEIGHT SAMPLES FIRST LAST TOTAL [STEP]

Everything is made here: no downloaded model, no texture files. The long axis is X. Each
layer is two half shells that share one crack line, so they close without a gap. Frame n of
TOTAL is a point on the story in pose(): closed, cracked, apart, then one stop per layer.

    ... -- turn OUT_DIR SIZE SAMPLES FRAMES [NAME[:FIRST-LAST] ...]

is one of the stills with the camera taken round it, 30 degrees either way, for a picture that
can be turned, and with `depth` in place of `turn` how near each part of those pictures is, from
which the page makes the turns in between (lib/spin.ts). It prints what the page has to know
about the camera.
Rendered in Cycles on a transparent film, so one set of frames works on any ground.
"""
import math
import random
import sys
import time

import bpy
import numpy as np
from mathutils import Matrix, Vector, noise

ARGS = sys.argv[sys.argv.index("--") + 1:]
DEPTH = ARGS[0] == "depth"
TURN = ARGS[0] == "turn" or DEPTH
NEAR = 1.6  # depth is kept from this far behind the middle of the thing to this far before it
# The moments encode.cjs cuts the stills from, in frames of 96.
STILLS = {"whole": 7, "cracked": 19, "husk": 58, "shell": 72, "flesh": 84, "water": 95}
if TURN:
    OUT, SIZE, SPP, FRAMES = ARGS[1], int(ARGS[2]), int(ARGS[3]), int(ARGS[4])
    W, H = SIZE * 1440 // 900, SIZE
    NAMES = ARGS[5:] or list(STILLS)
else:
    OUT, W, H, SPP, FIRST, LAST, TOTAL = ARGS[0], *map(int, ARGS[1:7])
    STEP = int((ARGS[7:] or [1])[0])
LONG = 1.07
LAYERS = {"husk": (1.00, 0.845), "shell": (0.83, 0.765), "flesh": (0.758, 0.60)}

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


# ---- geometry -------------------------------------------------------------

def surface(r, th, ph):
    r *= 1 + 0.022 * math.cos(3 * ph) * math.sin(th) ** 2
    return Vector((LONG * r * math.cos(th), r * math.sin(th) * math.cos(ph), r * math.sin(th) * math.sin(ph)))


def crack(ph):
    c, s = math.cos(ph), math.sin(ph)
    return 0.045 * noise.noise(Vector((c * 1.7, s * 1.7, 3.1))) + 0.022 * noise.noise(Vector((c * 6, s * 6, 9.2)))


def half(name, ro, ri, side, mats):
    nt, np_, nr = 150, 640, 14
    verts, faces, mat = [], [], []

    def ring(r, th):
        k = max(0.0, (th - 1.1) / (math.pi / 2 - 1.1)) ** 2
        for j in range(np_):
            ph = 2 * math.pi * j / np_
            v = surface(r, th, ph)
            verts.append((side * v.x + k * crack(ph), v.y, v.z))

    rows = [(ro, math.pi / 2 * i / nt, 0) for i in range(1, nt + 1)]
    rows += [(ro + (ri - ro) * i / nr, math.pi / 2, 1) for i in range(1, nr)]
    rows += [(ri, math.pi / 2 * i / nt, 2) for i in range(nt, 0, -1)]
    for r, th, _ in rows:
        ring(r, th)
    a, b = len(verts), len(verts) + 1
    verts += [tuple(surface(ro, 0, 0) * side), tuple(surface(ri, 0, 0) * side)]
    n = len(rows)
    for i in range(n - 1):
        zone = 1 if rows[i][2] == 1 or rows[i + 1][2] == 1 or rows[i][2] != rows[i + 1][2] else rows[i][2]
        for j in range(np_):
            k = (j + 1) % np_
            q = (i * np_ + j, i * np_ + k, (i + 1) * np_ + k, (i + 1) * np_ + j)
            faces.append(q if side > 0 else q[::-1])
            mat.append(zone)
    for j in range(np_):
        k = (j + 1) % np_
        f = (a, k, j)
        g = (b, (n - 1) * np_ + j, (n - 1) * np_ + k)
        faces += [f, g] if side > 0 else [f[::-1], g[::-1]]
        mat += [0, 2]
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    for m in mats:
        me.materials.append(m)
    me.polygons.foreach_set("material_index", mat)
    me.polygons.foreach_set("use_smooth", [True] * len(faces))
    me.update()
    ob = bpy.data.objects.new(name, me)
    scene.collection.objects.link(ob)
    return ob


def fibres(name, side, count, mat, seed):
    """Coir. Strands run from the pole to the crack, lie almost flat, and fray at the edge."""
    rnd = random.Random(seed)
    pts = 7
    pos, rad = np.zeros((count, pts, 3), np.float32), np.zeros((count, pts), np.float32)
    for i in range(count):
        th0 = math.acos(1 - rnd.random() * 0.999) * 0.985
        ph = rnd.random() * 2 * math.pi
        clump = noise.noise(Vector((math.cos(ph) * 5, math.sin(ph) * 5, th0 * 2.2)))
        length = 0.16 + 0.34 * rnd.random() ** 2
        lift = 0.012 + 0.05 * rnd.random() ** 3 + 0.03 * max(0, clump)
        swirl = (rnd.random() - 0.5) * 0.55 + clump * 0.5
        bend = (rnd.random() - 0.5) * 0.7
        over = math.pi / 2 + 0.16 * rnd.random() ** 2  # some reach past the crack and hide it
        length = min(length, over - th0)
        for k in range(pts):
            u = k / (pts - 1)
            th = th0 + length * u
            p2 = ph + (swirl * u + bend * u * u) * length / max(0.25, math.sin(th))
            v = surface(1.0 + lift * u ** 1.4 + 0.004, th, p2)
            c = max(0.0, (th - 1.1) / (math.pi / 2 - 1.1)) ** 2 * crack(p2)
            pos[i, k] = (side * v.x + c, v.y, v.z)
            rad[i, k] = 0.0033 * (1 - 0.75 * u) * (0.55 + 0.9 * rnd.random() if k == 0 else 1) + 0.0004
    cu = bpy.data.hair_curves.new(name)
    cu.add_curves([pts] * count)
    cu.points.foreach_set("position", pos.ravel())
    cu.points.foreach_set("radius", rad.ravel())
    cu.materials.append(mat)
    ob = bpy.data.objects.new(name, cu)
    scene.collection.objects.link(ob)
    return ob


# ---- materials ------------------------------------------------------------

def hexa(h):
    f = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return tuple(f(int(h[i:i + 2], 16) / 255) for i in (1, 3, 5)) + (1,)


def material(name, build):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    build(nt, nt.nodes["Principled BSDF"])
    return m


def ramp_noise(nt, scale, stretch, stops, detail=6, bump=0.0, dist=0.02, bsdf=None, socket="Base Color"):
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = stretch
    no = nt.nodes.new("ShaderNodeTexNoise")
    no.inputs["Scale"].default_value = scale
    no.inputs["Detail"].default_value = detail
    rp = nt.nodes.new("ShaderNodeValToRGB")
    el = rp.color_ramp.elements
    while len(el) < len(stops):
        el.new(0.5)
    for e, (p, c) in zip(el, stops):
        e.position, e.color = p, hexa(c)
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], no.inputs["Vector"])
    nt.links.new(no.outputs[0], rp.inputs["Fac"])
    nt.links.new(rp.outputs["Color"], bsdf.inputs[socket])
    if bump:
        bu = nt.nodes.new("ShaderNodeBump")
        bu.inputs["Strength"].default_value, bu.inputs["Distance"].default_value = bump, dist
        nt.links.new(no.outputs[0], bu.inputs["Height"])
        nt.links.new(bu.outputs["Normal"], bsdf.inputs["Normal"])
    return no, rp


def m_husk(nt, b):
    ramp_noise(nt, 9, (0.7, 5, 5), [(0.3, "#2E1A0C"), (0.7, "#6E4522")], bump=0.8, bsdf=b)
    b.inputs["Roughness"].default_value = 0.95


def m_husk_rim(nt, b):
    ramp_noise(nt, 26, (3.5, 1, 1), [(0.25, "#7A4E26"), (0.5, "#B98A52"), (0.75, "#DDB67C")], bump=1.0, dist=0.03, bsdf=b)
    b.inputs["Roughness"].default_value = 0.95


def m_husk_in(nt, b):
    ramp_noise(nt, 14, (0.8, 5, 5), [(0.3, "#8A5C30"), (0.7, "#C99A60")], bump=0.8, bsdf=b)
    b.inputs["Roughness"].default_value = 0.9


def m_shell(nt, b):
    no, rp = ramp_noise(nt, 7, (0.6, 6, 6), [(0.3, "#1E0F07"), (0.55, "#4A2A15"), (0.8, "#7B4D28")], bump=0.35, dist=0.012, bsdf=b)
    b.inputs["Roughness"].default_value = 0.42
    b.inputs["Coat Weight"].default_value = 0.25
    b.inputs["Coat Roughness"].default_value = 0.24
    # The three eyes, on the +X pole.
    tc = nt.nodes.new("ShaderNodeTexCoord")
    last = rp.outputs["Color"]
    for k in range(3):
        a = 2 * math.pi * k / 3 + 0.5
        p = surface(0.83, 0.27, a)
        d = nt.nodes.new("ShaderNodeVectorMath")
        d.operation = "DISTANCE"
        d.inputs[1].default_value = p
        nt.links.new(tc.outputs["Object"], d.inputs[0])
        r = nt.nodes.new("ShaderNodeMapRange")
        r.inputs["From Min"].default_value, r.inputs["From Max"].default_value = 0.065, 0.092
        nt.links.new(d.outputs["Value"], r.inputs["Value"])
        mx = nt.nodes.new("ShaderNodeMix")
        mx.data_type = "RGBA"
        mx.inputs[6].default_value = hexa("#120804")
        nt.links.new(r.outputs["Result"], mx.inputs["Factor"])
        nt.links.new(last, mx.inputs[7])
        last = mx.outputs[2]
    nt.links.new(last, b.inputs["Base Color"])


def m_shell_in(nt, b):
    ramp_noise(nt, 6, (1, 3, 3), [(0.3, "#2B150A"), (0.7, "#5C3518")], bsdf=b)
    b.inputs["Roughness"].default_value = 0.28


def m_testa(nt, b):
    ramp_noise(nt, 16, (0.7, 4, 4), [(0.3, "#5A3218"), (0.7, "#96643A")], bump=0.25, bsdf=b)
    b.inputs["Roughness"].default_value = 0.6


def m_flesh(nt, b):
    ramp_noise(nt, 30, (0.45, 1.4, 1.4), [(0.25, "#EDE8DA"), (0.6, "#FFFFFC")], detail=10, bump=0.45, dist=0.012, bsdf=b)
    b.inputs["Roughness"].default_value = 0.3
    b.inputs["Subsurface Weight"].default_value = 0.35
    b.inputs["Subsurface Radius"].default_value = (0.12, 0.1, 0.07)
    b.inputs["Coat Weight"].default_value = 0.35
    b.inputs["Coat Roughness"].default_value = 0.2
    b.inputs["Emission Color"].default_value = (1, 0.985, 0.95, 1)
    b.inputs["Emission Strength"].default_value = 0.15  # it is white in its own shade too


def m_water(nt, b):
    b.inputs["Base Color"].default_value = (0.86, 0.97, 0.98, 1)
    b.inputs["Transmission Weight"].default_value = 1
    b.inputs["IOR"].default_value = 1.33
    b.inputs["Roughness"].default_value = 0.0


def m_fibre(nt, b):
    hi = nt.nodes.new("ShaderNodeHairInfo")
    rp = nt.nodes.new("ShaderNodeValToRGB")
    el = rp.color_ramp.elements
    el.new(0.5)
    for e, (p, c) in zip(el, [(0, "#3B210F"), (0.55, "#7E5029"), (1, "#C08A4E")]):
        e.position, e.color = p, hexa(c)
    nt.links.new(hi.outputs["Random"], rp.inputs["Fac"])
    nt.links.new(rp.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.6


M = {k[2:]: material(k, f) for k, f in list(globals().items()) if k.startswith("m_")}
PARTS = {
    "husk": [M["husk"], M["husk_rim"], M["husk_in"]],
    "shell": [M["shell"], M["shell_in"], M["shell_in"]],
    "flesh": [M["testa"], M["flesh"], M["flesh"]],
}
obs = {}
for layer, (ro, ri) in LAYERS.items():
    for side, tag in ((-1, "L"), (1, "R")):
        obs[layer, side] = half(f"{layer}{tag}", ro, ri, side, PARTS[layer])
for side in (-1, 1):
    f = fibres(f"fibre{side}", side, 26000, M["fibre"], 7 + side)
    f.parent = obs["husk", side]
    f.visible_transmission = False  # in the water they are only scribbles

bpy.ops.mesh.primitive_uv_sphere_add(segments=320, ring_count=160, radius=1)
water = bpy.context.object
water.data.materials.append(M["water"])
bpy.ops.object.shade_smooth()
REST = np.array([v.co[:] for v in water.data.vertices], np.float32)


def set_water(t, r):
    co = REST.copy()
    for i, v in enumerate(REST):
        n = noise.noise(Vector((v[0] * 1.3 + t * 5, v[1] * 1.3, v[2] * 1.3 - t * 4)))
        m = noise.noise(Vector((v[0] * 2.7, v[1] * 2.7 + t * 7, v[2] * 2.7)))
        co[i] = v * (r * (1 + 0.075 * n + 0.028 * m))
    water.data.vertices.foreach_set("co", co.ravel())
    water.data.update()


# ---- light and camera -----------------------------------------------------

def area(loc, aim, energy, size, col=(1, 1, 1)):
    l = bpy.data.lights.new("l", "AREA")
    l.energy, l.size, l.color = energy, size, col
    o = bpy.data.objects.new("l", l)
    o.location = loc
    o.rotation_euler = (Vector(aim) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(o)


area((-3.5, -5.5, 6.5), (0, 0, 0), 900, 4.5, (1, 0.965, 0.92))
area((6.5, -2.0, 2.0), (0, 0, 0), 330, 3.0, (0.86, 0.95, 1))
area((1.0, 6.0, 4.5), (0, 0, 0.2), 900, 4.0, (1, 0.93, 0.82))
area((0, -3.0, -5.0), (0, 0, 0), 120, 5.0, (0.8, 0.93, 0.95))
world = bpy.data.worlds.new("w")
scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (0.62, 0.72, 0.74, 1)
world.node_tree.nodes["Background"].inputs[1].default_value = 0.42

cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
cam.data.lens = 70
scene.collection.objects.link(cam)
scene.camera = cam


# ---- the story ------------------------------------------------------------

def ease(x):
    x = min(1, max(0, x))
    return x * x * x * (x * (6 * x - 15) + 10)


def seg(t, a, b):
    return ease((t - a) / (b - a))


# Where each piece sits when apart, along X. The water stays in the middle.
APART = {("husk", -1): -2.55, ("shell", -1): -1.62, ("flesh", -1): -0.86, "water": 0.0,
         ("flesh", 1): 0.86, ("shell", 1): 1.62, ("husk", 1): 2.55}
PUSH = 15.0  # how far the rest back off when one piece is being talked about
# (time, piece in focus, distance, azimuth from the front, height angle, screen shift)
STOPS = [
    (0.00, None, 8.6, -14, 14, -0.17),
    (0.14, None, 8.6, 14, 15, -0.17),
    (0.40, None, 15.4, 34, 17, 0.0),
    (0.48, None, 15.4, 37, 17, 0.0),
    (0.59, ("husk", -1), 7.3, 48, 16, -0.17),
    (0.64, ("husk", -1), 7.2, 52, 16, -0.17),
    (0.73, ("shell", 1), 6.1, 58, 14, -0.17),
    (0.78, ("shell", 1), 6.0, 63, 14, -0.17),
    (0.86, ("flesh", -1), 5.5, 54, 18, -0.17),
    (0.91, ("flesh", -1), 5.4, 50, 18, -0.17),
    (0.98, "water", 4.6, 34, 10, -0.17),
    (1.00, "water", 4.5, 32, 10, -0.17),
]


def place(piece, focus):
    x = APART[piece]
    if focus is None or piece == focus:
        return x
    return x + math.copysign(PUSH, x - APART[focus])


def between(t):
    for a, b in zip(STOPS, STOPS[1:]):
        if t <= b[0]:
            return a, b, ease((t - a[0]) / (b[0] - a[0]))
    return STOPS[-1], STOPS[-1], 0


def pose(t, turn=0.0):
    a, b, k = between(t)
    mix = lambda x, y: x + (y - x) * k
    split, apart = seg(t, 0.11, 0.28), seg(t, 0.22, 0.42)
    roll = -0.35 + 0.6 * t
    for piece in APART:
        x = mix(place(piece, a[1]), place(piece, b[1]))
        if piece == "water":
            water.location = (x, 0, 0)
            continue
        side = piece[1]
        first = side * 0.42 * split
        obs[piece].location = (first + (x - first) * apart, 0, 0)
        obs[piece].rotation_euler = (roll + side * 0.10 * apart, 0, 0)
    set_water(t, 0.50 + 0.06 * seg(t, 0.90, 1.0))
    water.hide_render = t < 0.12
    aim = mix(APART[a[1]] if a[1] else 0, APART[b[1]] if b[1] else 0)
    dist, az, el, shift = (mix(a[i], b[i]) for i in range(2, 6))
    az, el = math.radians(az - turn), math.radians(el)
    d = Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el)))
    cam.location = Vector((aim, 0, 0)) + d * dist
    cam.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()
    cam.data.shift_x = shift


r = scene.render
r.engine = "CYCLES"
p = bpy.context.preferences.addons["cycles"].preferences
KIND = "METAL" if sys.platform == "darwin" else "OPTIX"
p.compute_device_type = KIND
p.get_devices()
for d in p.devices:
    d.use = d.type == KIND
scene.cycles.device = "GPU"
scene.cycles.samples = SPP
scene.cycles.use_denoising = True
scene.cycles.film_transparent_glass = True
scene.cycles.max_bounces = 8
scene.cycles.seed = 1
r.use_persistent_data = True
r.film_transparent = True
r.resolution_x, r.resolution_y = W, H
r.image_settings.file_format = "PNG"
r.image_settings.color_mode = "RGBA"
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
if TURN:
    # The object is two thirds of the way across the film: keep the square around it.
    r.use_border = r.use_crop_to_border = True
    r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = 516 / 1440, 1416 / 1440, 0, 1
    if DEPTH:
        m = bpy.data.materials.new("depth")
        m.use_nodes = True
        nt = m.node_tree
        nt.nodes.clear()
        cd, em, mo, away = (nt.nodes.new(f"ShaderNode{k}") for k in ("CameraData", "Emission", "OutputMaterial", "MapRange"))
        nt.links.new(cd.outputs["View Z Depth"], away.inputs["Value"])
        away.inputs["To Min"].default_value, away.inputs["To Max"].default_value = 1, 0
        nt.links.new(away.outputs["Result"], em.inputs["Color"])
        nt.links.new(em.outputs["Emission"], mo.inputs["Surface"])
        scene.view_layers[0].material_override = m
        scene.view_settings.view_transform, scene.view_settings.look = "Raw", "None"
        scene.cycles.use_denoising = False
        scene.cycles.device = "CPU"
        r.dither_intensity = 0
        r.image_settings.color_depth = "16"
    alone = {"husk": ("husk", -1), "shell": ("shell", 1), "flesh": ("flesh", -1), "water": "water"}
    for job in NAMES:
        t0 = time.time()
        name, _, part = job.partition(":")
        first, last = map(int, part.split("-")) if part else (0, FRAMES - 1)
        # From the side the pieces that backed off would come into the picture.
        for piece, ob in obs.items():
            for o in (ob, *ob.children):
                o.hide_render = name in alone and piece != alone[name]
        for i in range(first, last + 1):
            pose(STILLS[name] / 95, (2 * i / (FRAMES - 1) - 1) * 30)
            water.hide_render = alone.get(name, "water") != "water"
            if DEPTH:
                far = cam.location.length if name in ("whole", "cracked") else (cam.location - Vector((APART[alone[name]], 0, 0))).length
                away.inputs["From Min"].default_value, away.inputs["From Max"].default_value = far - NEAR, far + NEAR
                if i == first:
                    lens = cam.data.lens / 36 * W / (SIZE / 2)
                    height = math.degrees(math.asin((cam.location.z) / far))
                    print("VIEW", name, f"up: {height:.2f}, k: {lens / far:.4f}, inv: {1 / far:.4f}", flush=True)
            r.filepath = f"{OUT}/{name}/{i:02d}.png"
            bpy.ops.render.render(write_still=True)
        print("TURN", name, round(time.time() - t0, 1), "s", flush=True)
else:
    for n in range(FIRST, LAST + 1, STEP):
        t0 = time.time()
        pose(n / max(1, TOTAL - 1))
        r.filepath = f"{OUT}/{n:03d}.png"
        bpy.ops.render.render(write_still=True)
        print("FRAME", n, round(time.time() - t0, 1), "s", flush=True)
