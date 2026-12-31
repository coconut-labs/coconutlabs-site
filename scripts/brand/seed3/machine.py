"""Seed 3's marble machine: one model, used twice.

    BL=/Applications/Blender.app/Contents/MacOS/Blender
    $BL -b --python-exit-code 1 -P scripts/brand/seed3/machine.py -- glb OUT_DIR
        writes machine.glb (geometry with its shading baked into vertex colours)
        and track.json (where a marble's centre goes), for seeds/3/Machine.tsx
    $BL -b --python-exit-code 1 -P scripts/brand/seed3/machine.py -- still OUT_DIR SIZE SAMPLES [name ...]
        renders the stills with Cycles, transparent, marbles in place

Coordinates below are the page's: x right, y up, z towards the reader. Blender
has z up, so everything goes through P().
"""
import json
import math
import random
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix, Vector

ARGS = sys.argv[sys.argv.index("--") + 1 :]
MODE, OUT = ARGS[0], Path(ARGS[1])
OUT.mkdir(parents=True, exist_ok=True)

R = 0.16  # marble
WIRE = 0.026
UP = Vector((0, 1, 0))
random.seed(3)


def P(v):
    """Page coordinates to Blender's."""
    return Vector((v[0], -v[2], v[1]))


# ---- paint -----------------------------------------------------------------

PAINT = {
    "rail": ("#E9EEFF", 0.25, 0.0),
    "cream": ("#FFF3DC", 0.35, 0.0),
    "tomato": ("#FF4A26", 0.3, 0.0),
    "mint": ("#17C08A", 0.3, 0.0),
    "pink": ("#FF9CC2", 0.35, 0.0),
    "yellow": ("#FFC400", 0.18, 0.0),
    "steel": ("#C9D2EA", 0.3, 0.0),
    "navy": ("#101B66", 0.45, 0.0),
}


def linear(h):
    c = [int(h[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]


def material(name):
    m = bpy.data.materials.get(name)
    if m:
        return m
    col, rough, metal = PAINT[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*linear(col), 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if "Coat Weight" in b.inputs and name not in ("steel", "navy"):
        b.inputs["Coat Weight"].default_value = 0.35
        b.inputs["Coat Roughness"].default_value = 0.08
    return m


# ---- mesh helpers ----------------------------------------------------------

STATIC = []  # joined into one object per paint
MOVING = {}  # name -> (list of objects, pivot)


def add(bm, paint, name="part", moving=None, smooth=True):
    me = bpy.data.meshes.new(name)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    me.materials.append(material(paint))
    if moving:
        MOVING.setdefault(moving, []).append(ob)
    else:
        STATIC.append(ob)
    return ob


def tube(points, radius, paint, sides=16, closed=False, **kw):
    """A round wire along a list of page points."""
    pts = [Vector(p) for p in points]
    if not closed:
        # Shading is baked per ring, and a post with one ring at each end would
        # take the darkness of its feet all the way up.
        cut = [pts[0]]
        for a, b in zip(pts, pts[1:]):
            m = max(1, math.ceil((b - a).length / 0.3))
            cut += [a.lerp(b, k / m) for k in range(1, m + 1)]
        pts = cut
    bm = bmesh.new()
    rings = []
    n = len(pts)
    ref = None
    for i, p in enumerate(pts):
        a = pts[(i - 1) % n] if closed or i else pts[0]
        b = pts[(i + 1) % n] if closed or i < n - 1 else pts[-1]
        t = (b - a).normalized()
        if ref is None:
            ref = t.cross(UP if abs(t.dot(UP)) < 0.9 else Vector((1, 0, 0))).normalized()
        ref = (ref - t * ref.dot(t)).normalized()
        side = t.cross(ref)
        rings.append(
            [
                bm.verts.new(P(p + (ref * math.cos(k / sides * math.tau) + side * math.sin(k / sides * math.tau)) * radius))
                for k in range(sides)
            ]
        )
    pairs = list(zip(rings, rings[1:])) + ([(rings[-1], rings[0])] if closed else [])
    for r0, r1 in pairs:
        for k in range(sides):
            bm.faces.new((r0[k], r0[(k + 1) % sides], r1[(k + 1) % sides], r1[k]))
    if not closed:
        bm.faces.new(rings[0])
        bm.faces.new(rings[-1])
    return add(bm, paint, **kw)


def soft(profile, radius, steps=8):
    """A profile with its corners rounded. The two ends stay where they are."""
    pts = [Vector(p) for p in profile]
    out = [pts[0]]
    for a, p, b in zip(pts, pts[1:], pts[2:]):
        r = min(radius, (a - p).length * 0.48, (b - p).length * 0.48)
        s, e = p + (a - p).normalized() * r, p + (b - p).normalized() * r
        out += [s * (1 - t) ** 2 + p * 2 * t * (1 - t) + e * t * t for t in [k / steps for k in range(steps + 1)]]
    return [tuple(p) for p in out + [pts[-1]]]


def ball(r, squash=1.0, steps=32):
    return [(r * math.sin(math.pi * k / steps) if 0 < k < steps else 0.0, r * squash * math.cos(math.pi * k / steps)) for k in range(steps + 1)]


def dome(r, h, steps=10):
    """Half a ball that stands on a flat thing."""
    return [(r * math.sin(math.pi / 2 * k / steps) if k else 0.0, h * math.cos(math.pi / 2 * k / steps)) for k in range(steps + 1)]


def lathe(profile, centre, axis, paint, sides=96, **kw):
    """Turn a list of (radius, along) round an axis through centre."""
    axis = Vector(axis).normalized()
    u = axis.cross(UP if abs(axis.dot(UP)) < 0.9 else Vector((1, 0, 0))).normalized()
    v = axis.cross(u)
    c = Vector(centre)
    bm = bmesh.new()
    rings = []
    for r, h in profile:
        if r < 1e-5:
            rings.append([bm.verts.new(P(c + axis * h))])
        else:
            rings.append(
                [
                    bm.verts.new(P(c + axis * h + (u * math.cos(k / sides * math.tau) + v * math.sin(k / sides * math.tau)) * r))
                    for k in range(sides)
                ]
            )
    for a, b in zip(rings, rings[1:]):
        for k in range(sides):
            q = (k + 1) % sides
            if len(a) == 1:
                bm.faces.new((a[0], b[k], b[q]))
            elif len(b) == 1:
                bm.faces.new((a[k], a[q], b[0]))
            else:
                bm.faces.new((a[k], a[q], b[q], b[k]))
    return add(bm, paint, **kw)


def rounded(points, radius, steps=16):
    """Round the corners of a closed 2D outline."""
    out = []
    n = len(points)
    for i in range(n):
        p, a, b = (Vector(points[j % n]) for j in (i, i - 1, i + 1))
        r = min(radius, (a - p).length / 2.2, (b - p).length / 2.2)
        s, e = p + (a - p).normalized() * r, p + (b - p).normalized() * r
        for k in range(steps + 1):
            t = k / steps
            out.append(s * (1 - t) ** 2 + p * 2 * t * (1 - t) + e * t * t)
    return out


def inward(outline):
    """Which way is in, at each point of a closed outline."""
    n = len(outline)
    pts = [Vector(p) for p in outline]
    area = sum(a.x * b.y - b.x * a.y for a, b in zip(pts, pts[1:] + pts[:1]))
    out = []
    for k in range(n):
        t = (pts[(k + 1) % n] - pts[k - 1]).normalized()
        out.append(Vector((-t.y, t.x)) * (1 if area > 0 else -1))
    return out


def plate(outline, depth, centre, paint, bevel=0.03, plane="xy", core=(), **kw):
    """A flat shape with thickness, in the xy plane (facing the reader) or xz.
    Shading is baked per corner, so the flat sides carry rings of their own:
    smaller copies of the outline, or for one with bites in it, circles (core)."""
    c = Vector(centre)

    def put(p, d):
        return P(c + (Vector((p[0], p[1], d)) if plane == "xy" else Vector((p[0], d, p[1]))))

    bm = bmesh.new()
    pts = [Vector(p) for p in outline]
    n = len(pts)
    cen = sum(pts, Vector((0, 0))) / n
    way = inward(pts)
    turn = [math.pi / 2 * k / 6 for k in range(7)]
    edge = [(-depth / 2 + bevel * (1 - math.sin(t)), bevel * (1 - math.cos(t))) for t in reversed(turn)]
    layers = edge + [(-d, i) for d, i in reversed(edge)]
    rings = [[bm.verts.new(put(q + w * inset, d)) for q, w in zip(pts, way)] for d, inset in layers]
    for a, b in zip(rings, rings[1:]):
        for k in range(n):
            bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]))
    for ring, d in ((rings[0], -depth / 2), (rings[-1], depth / 2)):
        if core:
            last = ring
            for r in core:
                m = 72
                loop = [bm.verts.new(put(cen + Vector((math.cos(k / m * math.tau), math.sin(k / m * math.tau))) * r, d)) for k in range(m)]
                edges = [bm.edges.get((v[k], v[(k + 1) % len(v)])) or bm.edges.new((v[k], v[(k + 1) % len(v)])) for v in (last, loop) for k in range(len(v))]
                bmesh.ops.triangle_fill(bm, use_beauty=True, use_dissolve=False, edges=edges)
                last = loop
            # the fill also covers the hole it was given, on the last one only
            if not any(set(last) <= set(f.verts) for f in last[0].link_faces):
                bm.faces.new(last)
        else:
            last = ring
            for f in (0.05, 0.12, 0.22) if max((cen - q).length for q in pts) < 1.2 else (0.2, 0.5, 0.9, 1.3):
                loop = [bm.verts.new(put(q + w * bevel + (cen - q).normalized() * min(f, (cen - q).length * 0.75), d)) for q, w in zip(pts, way)]
                for k in range(n):
                    bm.faces.new((last[k], last[(k + 1) % n], loop[(k + 1) % n], loop[k]))
                last = loop
            bm.faces.new(last)
    return add(bm, paint, **kw)


# ---- the track -------------------------------------------------------------


def fillet(points, radius, step=0.05):
    """A 3D polyline with rounded corners, as evenly spaced points."""
    pts = [Vector(p) for p in points]
    out = [pts[0]]
    for i in range(1, len(pts) - 1):
        a, p, b = pts[i - 1], pts[i], pts[i + 1]
        r = min(radius, (a - p).length * 0.48, (b - p).length * 0.48)
        s, e = p + (a - p).normalized() * r, p + (b - p).normalized() * r
        out += [s * (1 - t) ** 2 + p * 2 * t * (1 - t) + e * t * t for t in [k / 14 for k in range(15)]]
    out.append(pts[-1])
    return even(out, step)


def even(pts, step=0.05):
    d = [0.0]
    for a, b in zip(pts, pts[1:]):
        d.append(d[-1] + (b - a).length)
    n = max(2, round(d[-1] / step))
    out, j = [], 0
    for k in range(n + 1):
        t = d[-1] * k / n
        while j < len(d) - 2 and d[j + 1] < t:
            j += 1
        f = 0 if d[j + 1] == d[j] else (t - d[j]) / (d[j + 1] - d[j])
        out.append(pts[j].lerp(pts[j + 1], min(1, max(0, f))))
    return out


def arc(centre, radius, a0, a1, n=40):
    """In the xy plane; angles in degrees, anticlockwise from +x."""
    return [
        Vector((centre[0] + radius * math.cos(math.radians(a0 + (a1 - a0) * k / n)), centre[1] + radius * math.sin(math.radians(a0 + (a1 - a0) * k / n)), centre[2]))
        for k in range(n + 1)
    ]


def uturn(x, y, z0, z1, drop, right):
    """Half a circle seen from above, from z0 to z1, losing a little height."""
    r = abs(z1 - z0) / 2
    zc = (z0 + z1) / 2
    s = 1 if z0 > z1 else -1
    return [
        Vector((x + (1 if right else -1) * r * math.sin(math.pi * k / 24), y - drop * k / 24, zc + s * r * math.cos(math.pi * k / 24)))
        for k in range(25)
    ]


DRUM = Vector((-1.35, 8.75, 0))
WHEEL1 = Vector((2.3, 5.85, 0))
W1R = 0.86
WHEEL2 = Vector((0.95, 2.0, -0.3))
W2R = 0.52
GATE = Vector((-0.55, 6.72, 0))
HELIX = (-0.35, -0.95, 0.95)  # x, z, radius
BIN = Vector((-2.05, 5.15, 0.75))
TUBES = [0.35, -0.1, -0.55, -1.0, -1.45]
TUBE_TOP, TUBE_LOW = 1.0, -0.62

A = (
    [Vector((-0.62, 8.2, 0)), Vector((2.0, 7.86, 0))]
    + uturn(2.0, 7.86, 0, -0.9, 0.1, True)
    + [Vector((-2.0, 7.2, -0.9))]
    + uturn(-2.0, 7.2, -0.9, 0, 0.12, False)
    + [GATE]
)
hx, hz, hr = HELIX
W1_IN, W1_OUT = 148, -78
in1 = arc(WHEEL1, W1R, W1_IN, W1_IN, 1)[0]
out1 = arc(WHEEL1, W1R, W1_OUT, W1_OUT, 1)[0]
W2_IN, W2_OUT = 150, -90
helix = [
    Vector((hx + hr * math.sin(-math.tau * 2 * k / 110), 4.62 - 1.35 * k / 110, hz + hr * math.cos(-math.tau * 2 * k / 110))) for k in range(111)
]
in2 = arc(WHEEL2, W2R, W2_IN, W2_IN, 1)[0]
out2 = arc(WHEEL2, W2R, W2_OUT, W2_OUT, 1)[0]


def cturn(x, y, z, drop):
    """The marble runs off the end, meets a curved stop and comes back below."""
    r = drop / 2
    return [Vector((x - r * 0.9 * math.sin(math.pi * k / 16), y - r + r * math.cos(math.pi * k / 16), z)) for k in range(17)]


TRACK = {
    # odd shapes slide in
    "in": fillet([(-3.55, 9.75, 0), (-2.3, 9.2, 0), (-1.75, 8.98, 0)], 0.3),
    # out of the drum, two ramps and two turns, to the gate
    "a": even([p for i, p in enumerate(A) if i == 0 or (p - A[i - 1]).length > 1e-4]),
    # let through: the queue for the big wheel
    "b": fillet([GATE, (1.0, 6.5, 0), (in1.x, in1.y, 0)], 0.3),
    # refused: over the side and into the bin
    "r": fillet([GATE, (-0.75, 6.62, 0.3), (-1.2, 6.35, 0.75), (-1.75, 6.1, 0.75), (BIN.x, 5.75, 0.75), (BIN.x, BIN.y, 0.75)], 0.3),
    "w1": even(arc(WHEEL1, W1R, W1_IN, W1_OUT, 60)),
    # round the column
    "c": even([out1, *fillet([out1 + Vector((-0.12, -0.06, 0)), (1.2, 4.72, 0), (hx, 4.62, 0)], 0.2), *helix[1:], Vector((-1.15, 3.2, 0))]),
    # each user gets a lane to the small wheel
    "y": even([Vector((-1.15, 3.2, 0)), Vector((-2.0, 3.1, 0)), *cturn(-2.0, 3.1, 0, 0.55), Vector((in2.x, in2.y, 0))]),
    "q": even(
        [Vector((-1.15, 3.2, 0)), *fillet([(-1.15, 3.2, 0), (-1.5, 3.16, -0.15), (-1.85, 3.12, -0.6), (-2.3, 3.07, -0.6)], 0.3)[1:], *cturn(-2.3, 3.07, -0.6, 0.52), Vector((in2.x, in2.y, -0.6))]
    ),
    "w2y": even([Vector((p.x, p.y, 0)) for p in arc(WHEEL2, W2R, W2_IN, W2_OUT, 40)]),
    "w2q": even([Vector((p.x, p.y, -0.6)) for p in arc(WHEEL2, W2R, W2_IN, W2_OUT, 40)]),
    # both lanes to the counting tubes
    "dy": fillet([(out2.x, out2.y, 0), (0.75, 1.42, -0.12), (TUBES[0], 1.34, -0.3), (TUBES[-1], 1.1, -0.3)], 0.25),
    "dq": fillet([(out2.x, out2.y, -0.6), (0.75, 1.42, -0.48), (TUBES[0], 1.34, -0.3), (TUBES[-1], 1.1, -0.3)], 0.25),
}


def frame(pts, i):
    a, b = pts[max(0, i - 1)], pts[min(len(pts) - 1, i + 1)]
    t = (b - a).normalized()
    flat = Vector((t.x, 0, t.z))
    side = flat.normalized().cross(UP) if flat.length > 0.15 else None
    return t, side


def rails(pts, start=0, end=None, gauge=0.108, follow=False):
    """Two wires under the marble. With follow they stay on the same side of it
    all the way, which on a turn over the edge is the outside: a stop."""
    pts = pts[start:end]
    left, right, last, under = [], [], None, None
    for i, p in enumerate(pts):
        t, side = frame(pts, i)
        side = side or last or Vector((0, 0, 1))
        if last and side.dot(last) < 0:
            side = -side
        last = side
        down = side.cross(t).normalized()
        if down.dot(under) < 0 if follow and under else down.y > 0:
            down = -down
        under = down
        low = p + down * 0.15
        left.append(low + side * gauge)
        right.append(low - side * gauge)
    tube(left, WIRE, "rail")
    tube(right, WIRE, "rail")
    for i in range(8, len(pts) - 4, 16):  # sleepers
        t, side = frame(pts, i)
        side = side or Vector((0, 0, 1))
        q = (Vector(left[i]) + Vector(right[i])) / 2
        q += (q - pts[i]).normalized() * 0.028
        tube([q + side * 0.135, q - side * 0.135], 0.018, "rail", sides=12)


def build():
    # odd shapes come down a tray into the drum
    # it stops at the drum's shell: inside, its side would lie in the drum's front
    tray = [p for p in TRACK["in"] if (p - DRUM).xy.length > 0.72]
    bm = bmesh.new()
    prof = [(-0.3, 0.16), (-0.3, -0.13), (-0.26, -0.17), (0.26, -0.17), (0.3, -0.13), (0.3, 0.16), (0.26, 0.16), (0.25, -0.12), (-0.25, -0.12), (-0.26, 0.16)]
    rings = []
    for i, p in enumerate(tray[::3] + [tray[-1]]):
        t, side = frame(tray, min(i * 3, len(tray) - 1))
        nrm = t.cross(side) if t.cross(side).y > 0 else side.cross(t)
        rings.append([bm.verts.new(P(p + side * a + nrm * b)) for a, b in prof])
    for a, b in zip(rings, rings[1:]):
        for k in range(len(prof)):
            q = (k + 1) % len(prof)
            bm.faces.new((a[k], a[q], b[q], b[k]))
    bm.faces.new(rings[0])
    bm.faces.new(rings[-1])
    add(bm, "tomato", smooth=False)

    # the drum: a shell with a dark mouth, and a turning front with holes
    lathe(soft([(0.0, -0.5), (0.76, -0.5), (0.76, 0.36), (0.63, 0.36), (0.62, 0.28), (0.0, 0.28)], 0.07), DRUM, (0, 0, 1), "cream", sides=160)
    bm = bmesh.new()
    seg = 180
    holes = [(0.36, k * 60 + 30, 0.115) for k in range(6)] + [(0.0, 0, 0.1)]
    # a disc with holes, as a grid cut by distance: simple, and the bake smooths it
    disc_y = 0.4
    outer = [Vector((0.58 * math.cos(k / seg * math.tau), 0.58 * math.sin(k / seg * math.tau))) for k in range(seg)]
    loops = [outer]
    for r, a, h in holes:
        c = Vector((r * math.cos(math.radians(a)), r * math.sin(math.radians(a))))
        loops.append([c + Vector((h * math.cos(-k / 72 * math.tau), h * math.sin(-k / 72 * math.tau))) for k in range(72)])
    for z in (disc_y - 0.05, disc_y + 0.05):
        edges = []
        for loop in loops:
            vs = [bm.verts.new(P(DRUM + Vector((p.x, p.y, z)))) for p in loop]
            edges += [bm.edges.new((vs[k], vs[(k + 1) % len(vs)])) for k in range(len(vs))]
        bmesh.ops.triangle_fill(bm, use_beauty=True, use_dissolve=False, edges=edges)
    bm.verts.ensure_lookup_table()
    half = len(bm.verts) // 2
    i = 0
    for loop in loops:
        n = len(loop)
        for k in range(n):
            q = (k + 1) % n
            bm.faces.new((bm.verts[i + k], bm.verts[i + q], bm.verts[half + i + q], bm.verts[half + i + k]))
        i += n
    add(bm, "tomato", moving="drum", smooth=False)
    # a spout under the drum
    tube(fillet([DRUM + Vector((0.42, -0.42, 0)), DRUM + Vector((0.6, -0.55, 0)), DRUM + Vector((0.78, -0.58, 0))], 0.2, 0.02), 0.2, "cream", sides=56)

    a = TRACK["a"]
    rails(a, 2)
    rails(TRACK["b"], 6, -3)
    rails(TRACK["r"], 8, 44)
    rails(TRACK["c"], 5)
    for lane, start in (("y", 0), ("q", 3)):
        # off the end of one pair, round a stop, and onto the pair below
        pts = TRACK[lane]
        steep = next(i for i in range(5, len(pts)) if frame(pts, i)[0].y < -0.45)
        rails(pts, start, steep)
        rails(pts[steep + 1 : -3][::-1], follow=True)
    rails(TRACK["dy"], 5, 26)
    rails(TRACK["dq"], 5, 26)
    rails(TRACK["dy"], 24)

    # the gate: a post with a paddle that swings across the track
    tube([GATE + Vector((0.02, -0.2, -0.32)), GATE + Vector((0.02, 0.52, -0.32))], 0.05, "tomato", sides=32)
    lathe(ball(0.12, 0.92), GATE + Vector((0.02, 0.56, -0.32)), (0, 1, 0), "tomato", sides=64)
    plate(rounded([(-0.03, -0.12), (0.52, -0.12), (0.52, 0.12), (-0.03, 0.12)], 0.09), 0.06, GATE + Vector((0.02, 0.12, -0.32)), "tomato", bevel=0.015, moving="gate")

    # the bin the refused ones go to
    lathe(soft([(0.0, -0.86), (0.39, -0.86), (0.5, 0.07), (0.54, 0.08), (0.54, 0.12), (0.47, 0.12), (0.36, -0.78), (0.0, -0.78)], 0.04), BIN, (0, 1, 0), "yellow", sides=128)

    # the two wheels: a rim with a notch for each marble, spokes, a hub
    for name, c, r, n, paint, zs in (("wheel1", WHEEL1, W1R, 8, "mint", [0.0]), ("wheel2", WHEEL2, W2R, 6, "pink", [0.3, -0.3])):
        out = []
        for k in range(n):
            mid = k / n * math.tau
            # out to the rim between notches, and a round bite at each one
            half_notch = math.asin(min(0.95, (R + 0.02) / r))
            gap = math.tau / n - 2 * half_notch
            bite = R + 0.02
            e, f = Vector((math.cos(mid), math.sin(mid))), Vector((-math.sin(mid), math.cos(mid)))
            notch = lambda t: e * (r - bite * math.sin(t)) - f * (bite * math.cos(t))
            rim = lambda u: Vector((math.cos(mid + half_notch + gap * u), math.sin(mid + half_notch + gap * u))) * (r + 0.07 * math.sin(math.pi * u))
            cut_t, cut_u = 0.05 / bite, 0.05 / (r * gap)

            def corner(a, p, b):
                return [a * (1 - t) ** 2 + p * 2 * t * (1 - t) + b * t * t for t in [q / 8 for q in range(1, 8)]]

            out += [notch(cut_t + (math.pi - 2 * cut_t) * q / 28) for q in range(29)]
            out += corner(notch(math.pi - cut_t), notch(math.pi), rim(cut_u))
            out += [rim(cut_u + (1 - 2 * cut_u) * q / 12) for q in range(13)]
            turn_by = math.tau / n
            nxt = lambda v: Vector((v.x * math.cos(turn_by) - v.y * math.sin(turn_by), v.x * math.sin(turn_by) + v.y * math.cos(turn_by)))
            out += corner(rim(1 - cut_u), rim(1), nxt(notch(cut_t)))
        for z in zs:
            plate(out, 0.2, c + Vector((0, 0, z)), paint, bevel=0.025, core=(r - R - 0.09, (r - R) * 0.55), moving=name)
        front = max(zs) + 0.1
        lathe(soft([(0.0, 0.1), (0.16, 0.1), (0.16, 0.0)], 0.05), c + Vector((0, 0, front)), (0, 0, 1), "cream", sides=72, moving=name)
        for k in range(n):
            ang = (k + 0.5) / n * math.tau
            lathe(dome(0.05, 0.035), c + Vector((math.cos(ang) * r * 0.62, math.sin(ang) * r * 0.62, front)), (0, 0, 1), "cream", sides=40, moving=name)
        tube([c + Vector((0, 0, front)), c + Vector((0, 0, -1.55))], 0.06, "steel", sides=32)
        # a guard keeps the marble in its notch
        zz = 0 if name == "wheel1" else 0.0
        a0, a1 = (128, -58) if name == "wheel1" else (118, -66)
        for z in ([-0.1, 0.1] if name == "wheel1" else [0.0, -0.6]):
            tube([Vector((p.x, p.y, z + zz)) for p in arc(c, r + R + 0.05, a0, a1, 110)], WIRE, "rail")

    # the column inside the spiral
    tube([Vector((hx, y, hz)) for y in (-1.0, 2.0, 5.2)], 0.09, "cream", sides=48)
    lathe(ball(0.155), (hx, 5.22, hz), (0, 1, 0), "tomato", sides=72)
    for k in range(8, 111, 14):
        p = helix[k]
        tube([Vector((hx, p.y - 0.18, hz)), Vector((p.x, p.y - 0.18, p.z))], 0.02, "rail", sides=12)

    # two posts and what hangs from them
    for x in (-1.35, 1.65):
        tube([Vector((x, y, -1.6)) for y in (-1.0, 4.0, 9.3)], 0.075, "cream", sides=44)
        lathe(ball(0.135), (x, 9.34, -1.6), (0, 1, 0), "tomato", sides=72)

    def arm(p, post):
        p = Vector(p)
        tube(fillet([Vector((post, p.y, -1.6)), Vector((p.x, p.y, -1.6)), p], 0.22) if abs(p.x - post) > 0.05 else [Vector((post, p.y, -1.6)), p], 0.03, "steel", sides=18)

    arm(DRUM + Vector((0, 0, -0.5)), -1.35)
    for seg, i, post in (("a", 30, 1.65), ("a", 58, 1.65), ("a", 100, 1.65), ("a", 150, -1.35), ("b", 18, 1.65), ("c", 14, 1.65), ("y", 12, -1.35), ("q", 40, -1.35), ("dy", 40, -1.35)):
        q = TRACK[seg][min(i, len(TRACK[seg]) - 1)] - Vector((0, 0.19, 0))
        arm(q, post)
    tube([Vector((-1.35, 9.05, -1.6)), Vector((1.65, 9.05, -1.6))], 0.04, "steel", sides=24)
    tube([BIN + Vector((0, -0.86, 0)), BIN + Vector((0, -6.1, 0))], 0.05, "cream", sides=32)

    # the counting tubes, as wire cages so the marbles can be seen and counted
    for x in TUBES:
        for k in range(4):
            a = math.radians(45 + 90 * k)
            o = Vector((x + 0.185 * math.cos(a), 0, -0.3 + 0.185 * math.sin(a)))
            tube([o + Vector((0, TUBE_LOW - 0.2, 0)), o + Vector((0, TUBE_TOP, 0))], 0.016, "rail", sides=12)
        for y in (TUBE_TOP, TUBE_LOW + 0.62, TUBE_LOW - 0.18):
            tube([Vector((x + 0.2 * math.cos(k / 64 * math.tau), y, -0.3 + 0.2 * math.sin(k / 64 * math.tau))) for k in range(64)], 0.02, "rail", sides=12, closed=True)
    # the base
    plate(rounded([(-3.1, -2.3), (3.3, -2.3), (3.3, 1.5), (-3.1, 1.5)], 0.7, 30), 0.24, (0, -1.1, 0), "tomato", bevel=0.05, plane="xz")


def join(objs, name, pivot=None):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1:
        bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    ob.name = ob.data.name = name
    if pivot is not None:
        ob.data.transform(Matrix.Translation(-P(pivot)))
        ob.location = P(pivot)
    return ob


# ---- light and camera for the stills ---------------------------------------


def studio():
    w = bpy.data.worlds.new("w")
    bpy.context.scene.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.75, 0.82, 1, 1)
    w.node_tree.nodes["Background"].inputs[1].default_value = 0.55
    for loc, size, power in (((-6, 13, 8), 6, 1500), ((8, 7, 7), 5, 480), ((2, 12, -8), 5, 700)):
        l = bpy.data.lights.new("a", "AREA")
        l.size, l.energy = size, power
        o = bpy.data.objects.new("a", l)
        o.location = P(loc)
        o.rotation_euler = (P((0, 4.5, 0)) - o.location).to_track_quat("-Z", "Y").to_euler()
        bpy.context.scene.collection.objects.link(o)


VIEWS = {  # what to look at, how much of it (height), turned by, from above
    "whole": ((-0.05, 4.05, -0.4), 13.0, 24, 14),
    "drum": ((-1.0, 8.55, 0), 3.5, 20, 12),
    "gate": ((-0.1, 6.35, 0), 4.6, 24, 16),
    "wheel": ((-0.1, 2.75, -0.3), 4.2, 22, 14),
    "tubes": ((-0.4, 0.45, -0.3), 3.3, 20, 12),
    "spiral": ((-0.1, 4.2, -0.5), 3.6, 24, 16),
}


def marble(p, paint, r=R):
    me = bpy.data.meshes.new("m")
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=96, v_segments=64, radius=r)
    bm.to_mesh(me)
    bm.free()
    for q in me.polygons:
        q.use_smooth = True
    me.materials.append(material(paint))
    o = bpy.data.objects.new("m", me)
    o.location = P(p)
    bpy.context.scene.collection.objects.link(o)


def place_marbles():
    def along(seg, ks, quiet=()):
        pts = TRACK[seg]
        for k in ks:
            if 0 <= k < len(pts):
                marble(pts[k], "tomato" if k in quiet else "yellow")

    along("a", [12, 40, 68, 96, 120, 150, 163], (68, 163))
    along("b", [len(TRACK["b"]) - 4 - 7 * i for i in range(5)], (len(TRACK["b"]) - 4 - 14,))
    along("r", [20, 38])
    along("w1", [2, 16, 30, 44], (16,))
    along("c", [14, 40, 70, 105, 140, 175, 210], (70, 175))
    along("y", [len(TRACK["y"]) - 4 - 7 * i for i in range(6)])
    along("q", [len(TRACK["q"]) - 4], (len(TRACK["q"]) - 4,))
    along("w2y", [14])
    along("w2q", [4], (4,))
    along("dy", [20, 44])
    for x, n, reds in zip(TUBES, (3, 5, 4, 5, 2), ((1,), (3,), (0, 2), (4,), ())):
        for i in range(n):
            marble((x, TUBE_LOW + 0.02 + i * 0.325, -0.3), "tomato" if i in reds else "yellow")
    for i in range(9):  # in the bin
        a = i * 2.4
        marble((BIN.x + 0.24 * math.cos(a), BIN.y - 0.2 + (i % 3) * 0.09, BIN.z + 0.24 * math.sin(a)), "yellow")
    for i, k in enumerate((4, 13, 22)):  # odd shapes
        p = TRACK["in"][k]
        bm = bmesh.new()
        if i % 2:
            bmesh.ops.create_cone(bm, segments=5, radius1=0.17, radius2=0.08, depth=0.24, cap_ends=True)
        else:
            bmesh.ops.create_cube(bm, size=0.25)
        rot = Matrix.Rotation(0.6 + i, 4, "X") @ Matrix.Rotation(0.5 * i, 4, "Z")
        bmesh.ops.transform(bm, matrix=Matrix.Translation(P(p)) @ rot, verts=bm.verts)
        add(bm, ("mint", "pink", "navy")[i], smooth=False)


def camera(view):
    at, height, turn, up = VIEWS[view]
    cam = bpy.data.cameras.new("c")
    cam.lens = 85
    cam.sensor_width = cam.sensor_height = 36
    dist = height / 2 / math.tan(cam.angle / 2)
    a, b = math.radians(turn), math.radians(up)
    at = Vector(at)
    eye = at + Vector((math.sin(a) * math.cos(b), math.sin(b), math.cos(a) * math.cos(b))) * dist
    o = bpy.data.objects.new("c", cam)
    o.location = P(eye)
    o.rotation_euler = (P(at) - P(eye)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(o)
    bpy.context.scene.camera = o


def cycles(samples):
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "METAL"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = True
    s.cycles.device = "GPU"
    s.cycles.samples = samples
    s.cycles.use_denoising = True
    s.render.film_transparent = True
    s.view_settings.view_transform = "Khronos PBR Neutral"
    return s


bpy.ops.wm.read_factory_settings(use_empty=True)
build()

if MODE == "still":
    size, samples = int(ARGS[2]), int(ARGS[3])
    studio()
    place_marbles()
    s = cycles(samples)
    s.render.resolution_x = s.render.resolution_y = size
    for name in ARGS[4:] or VIEWS:
        camera(name)
        s.render.filepath = str(OUT / f"{name}.png")
        bpy.ops.render.render(write_still=True)
else:
    groups = {}
    for o in STATIC:
        groups.setdefault(o.data.materials[0].name, []).append(o)
    objs = [join(v, f"static-{k}") for k, v in groups.items()]
    pivots = {"drum": DRUM + Vector((0, 0, 0.4)), "wheel1": WHEEL1, "wheel2": WHEEL2, "gate": GATE + Vector((0.02, 0.12, -0.32))}
    for name, parts in MOVING.items():
        objs.append(join(parts, name, pivots[name]))

    # shade the corners once, here, so the page does not have to
    cycles(48)
    w = bpy.data.worlds.new("w")
    bpy.context.scene.world = w
    w.light_settings.distance = 1.2
    for o in objs:
        o.data.color_attributes.new("AO", "BYTE_COLOR", "POINT")
        o.data.color_attributes.active_color_index = 0
    for o in objs:
        bpy.ops.object.select_all(action="DESELECT")
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(
        filepath=str(OUT / "machine.glb"), export_format="GLB", use_selection=True, export_yup=True,
        export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_texcoords=False, export_animations=False, export_apply=True,
    )
    rnd = lambda v: [round(c, 3) for c in v]
    (OUT / "track.json").write_text(
        json.dumps(
            {
                "r": R,
                "seg": {k: [c for p in v for c in rnd(p)] for k, v in TRACK.items()},
                "wheel1": {"at": rnd(WHEEL1), "n": 8, "from": W1_IN, "to": W1_OUT},
                "wheel2": {"at": rnd(WHEEL2), "n": 6, "from": W2_IN, "to": W2_OUT},
                "tubes": {"x": TUBES, "z": -0.3, "low": TUBE_LOW + 0.02, "track": 1.0},
                "bin": rnd(BIN),
                "pivots": {k: rnd(v) for k, v in pivots.items()},
            },
            separators=(",", ":"),
        )
    )
    tris = sum(len(p.vertices) - 2 for o in objs for p in o.data.polygons)
    print("OK", tris, "triangles", (OUT / "machine.glb").stat().st_size // 1024, "KB glb", (OUT / "track.json").stat().st_size // 1024, "KB track")
