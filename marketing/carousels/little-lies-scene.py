"""Renders the realistic 3D pictures behind the "Little lies" carousel.

One wide studio set is photographed slide by slide, so the tooth's wooden nose
runs straight through all six pictures.
Needs Python 3.13 with: pip install bpy scikit-image
Usage: python little-lies-scene.py <out dir> <font.ttf> [slides, e.g. 0,3] [samples] [scale %]
"""

import math
import random
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
from skimage.measure import marching_cubes

OUT = Path(sys.argv[1])
FONT = sys.argv[2]
SLIDES = [int(n) for n in sys.argv[3].split(",")] if len(sys.argv) > 3 else list(range(6))
SAMPLES = int(sys.argv[4]) if len(sys.argv) > 4 else 160
SCALE = int(sys.argv[5]) if len(sys.argv) > 5 else 100
W = 10.8  # one slide is 10.8 x 13.5 units: 100 px per unit
TILT = math.radians(9)
FLOOR = -3.95
NOSE_R = 0.27

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
random.seed(4)


def linear(hex_colour):
    c = [int(hex_colour[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    return (*[v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c], 1)


PINK, BLUSH, INK, TEAL = (linear(c) for c in ("#d2027f", "#f7bdd8", "#2a0a1c", "#0a7f9c"))


# ---------- materials ----------
def material(name, colour=(1, 1, 1, 1), rough=0.4, metal=0.0, coat=0.0, sss=0.0, bump=0.0, bump_scale=8.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    b = n["Principled BSDF"]
    b.inputs["Base Color"].default_value = colour
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = 0.06
    b.inputs["Subsurface Weight"].default_value = sss
    b.inputs["Subsurface Radius"].default_value = (0.5, 0.3, 0.2)
    b.inputs["Subsurface Scale"].default_value = 0.35
    if bump:
        noise, bn, tc = n.new("ShaderNodeTexNoise"), n.new("ShaderNodeBump"), n.new("ShaderNodeTexCoord")
        noise.inputs["Scale"].default_value = bump_scale
        noise.inputs["Detail"].default_value = 5
        bn.inputs["Strength"].default_value = bump
        bn.inputs["Distance"].default_value = 0.05
        l.new(tc.outputs["Object"], noise.inputs["Vector"])
        l.new(noise.outputs["Fac"], bn.inputs["Height"])
        l.new(bn.outputs["Normal"], b.inputs["Normal"])
    return m


def picture(name, path):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    b, t = n["Principled BSDF"], n.new("ShaderNodeTexImage")
    t.image = bpy.data.images.load(str(path))
    b.inputs["Base Color"].default_value = (0, 0, 0, 1)
    b.inputs["Roughness"].default_value = 0.12
    b.inputs["Specular IOR Level"].default_value = 0.25
    b.inputs["Emission Strength"].default_value = 1
    l.new(t.outputs["Color"], b.inputs["Emission Color"])
    return m


def wood():
    m = material("wood", rough=0.42, coat=0.25)
    n, l = m.node_tree.nodes, m.node_tree.links
    b = n["Principled BSDF"]
    tc, mp = n.new("ShaderNodeTexCoord"), n.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (0.35, 5, 5)
    grain, ramp, bn = n.new("ShaderNodeTexNoise"), n.new("ShaderNodeValToRGB"), n.new("ShaderNodeBump")
    grain.inputs["Scale"].default_value = 2.2
    grain.inputs["Detail"].default_value = 9
    grain.inputs["Distortion"].default_value = 0.6
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[1].position = 0.32, 0.68
    ramp.color_ramp.elements[0].color = linear("#9a5a2c")
    ramp.color_ramp.elements[1].color = linear("#e3b27c")
    bn.inputs["Strength"].default_value = 0.35
    bn.inputs["Distance"].default_value = 0.03
    l.new(tc.outputs["Object"], mp.inputs["Vector"])
    l.new(mp.outputs["Vector"], grain.inputs["Vector"])
    l.new(grain.outputs["Fac"], ramp.inputs["Fac"])
    l.new(ramp.outputs["Color"], b.inputs["Base Color"])
    l.new(grain.outputs["Fac"], bn.inputs["Height"])
    l.new(bn.outputs["Normal"], b.inputs["Normal"])
    return m


def enamel():
    """White crown fading to ivory roots below the gum line."""
    m = material("enamel", rough=0.24, coat=0.8, sss=0.18, bump=0.16, bump_scale=3)
    n, l = m.node_tree.nodes, m.node_tree.links
    a = n.new("ShaderNodeVertexColor")
    a.layer_name = "tone"
    l.new(a.outputs["Color"], n["Principled BSDF"].inputs["Base Color"])
    return m


WHITE = material("white plastic", linear("#f6f1f3"), 0.28, coat=0.4)
BLACK = material("black", linear("#14090f"), 0.08, coat=1)
SOFT_BLACK = material("soft black", linear("#1c0c14"), 0.45)
CHROME = material("chrome", (0.86, 0.87, 0.89, 1), 0.09, 1)
STEEL = material("steel", (0.62, 0.63, 0.66, 1), 0.24, 1)
TEAL_M = material("teal plastic", TEAL, 0.25, coat=0.5)
PINK_M = material("pink", PINK, 0.35, coat=0.3)
PAPER = material("paper", linear("#fbf7f4"), 0.6)
SILK = material("silk", (1, 1, 1, 1), 0.4)
LEAF = material("leaf", linear("#4d8b31"), 0.4, coat=0.2, bump=0.4, bump_scale=9)
ENAMEL, WOOD = enamel(), wood()


# ---------- helpers ----------
def finish(obj, mat, parent=None, smooth=True):
    if mat:
        obj.data.materials.clear()
        obj.data.materials.append(mat)
    if smooth and obj.type == "MESH":
        for p in obj.data.polygons:
            p.use_smooth = True
    if parent:
        obj.parent = parent
    return obj


def empty(x=0, y=0, z=0, rot=(0, 0, 0)):
    e = bpy.data.objects.new("group", None)
    scene.collection.objects.link(e)
    e.location, e.rotation_euler = (x, y, z), rot
    return e


def mesh(verts, faces, mat, parent=None):
    d = bpy.data.meshes.new("mesh")
    d.from_pydata(verts, [], faces)
    o = bpy.data.objects.new("mesh", d)
    scene.collection.objects.link(o)
    return finish(o, mat, parent)


def ball(loc, size, mat, parent=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, location=loc)
    o = bpy.context.object
    o.scale = size if isinstance(size, tuple) else (size,) * 3
    return finish(o, mat, parent)


def rounded(size, radius, loc, mat, parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object
    o.data.transform(Matrix.Diagonal((*size, 1)))
    mod = o.modifiers.new("bevel", "BEVEL")
    mod.width, mod.segments = radius, 10
    finish(o, mat, parent)
    o.modifiers.new("normals", "WEIGHTED_NORMAL")
    return o


def disc(r, depth, loc, mat, parent=None, bevel=0.0):
    """A cylinder whose flat side faces the camera."""
    bpy.ops.mesh.primitive_cylinder_add(vertices=128, radius=r, depth=depth, location=loc, rotation=(math.pi / 2, 0, 0))
    o = bpy.context.object
    if bevel:
        mod = o.modifiers.new("bevel", "BEVEL")
        mod.width, mod.segments, mod.angle_limit = bevel, 6, math.radians(60)
        mod.limit_method = "ANGLE"
    finish(o, mat, parent)
    o.modifiers.new("normals", "WEIGHTED_NORMAL")
    return o


def tube(points, r, mat, parent=None, cyclic=False, radii=None, smooth=True):
    c = bpy.data.curves.new("tube", "CURVE")
    c.dimensions, c.bevel_depth, c.bevel_resolution, c.use_fill_caps = "3D", r, 6, True
    s = c.splines.new("NURBS" if smooth else "POLY")
    s.points.add(len(points) - 1)
    for i, p in enumerate(points):
        s.points[i].co = (*p, 1)
        s.points[i].radius = radii[i] if radii else 1
    s.use_cyclic_u = cyclic
    if smooth:
        s.order_u, s.use_endpoint_u, s.resolution_u = min(4, len(points)), True, 12
    o = bpy.data.objects.new("tube", c)
    scene.collection.objects.link(o)
    return finish(o, mat, parent)


FONT_DATA = bpy.data.fonts.load(FONT)


def words(text, size, loc, mat, parent=None, depth=0.008, rot=(math.pi / 2, 0, 0)):
    c = bpy.data.curves.new("words", "FONT")
    c.body, c.font, c.size, c.extrude = text, FONT_DATA, size, depth
    c.align_x, c.align_y = "CENTER", "CENTER"
    o = bpy.data.objects.new("words", c)
    scene.collection.objects.link(o)
    o.location, o.rotation_euler = loc, rot
    return finish(o, mat, parent)


# ---------- the tooth ----------
def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


def tooth_shape():
    step = 0.055
    xs, ys, zs = np.arange(-2.7, 2.7, step), np.arange(-2.4, 2.4, step), np.arange(-4.3, 2.9, step)
    x, y, z = np.meshgrid(xs, ys, zs, indexing="ij")

    def blob(c, r):
        q = np.sqrt(((x - c[0]) / r[0]) ** 2 + ((y - c[1]) / r[1]) ** 2 + ((z - c[2]) / r[2]) ** 2)
        return (q - 1) * min(r)

    def limb(a, b, ra, rb):
        a, b = np.array(a), np.array(b)
        ab = b - a
        t = np.clip(((x - a[0]) * ab[0] + (y - a[1]) * ab[1] + (z - a[2]) * ab[2]) / ab.dot(ab), 0, 1)
        d = np.sqrt((x - a[0] - t * ab[0]) ** 2 + (y - a[1] - t * ab[1]) ** 2 + (z - a[2] - t * ab[2]) ** 2)
        return d - (ra + (rb - ra) * t)

    d = blob((0, 0, 0.25), (2.12, 1.82, 1.75))
    d = smin(d, blob((0, 0, -1.1), (1.72, 1.45, 1.1)), 0.7)
    cusps = [(-1.0, -0.8, 1.35), (1.02, -0.78, 1.28), (-0.98, 0.8, 1.42), (0.98, 0.8, 1.36)]
    for c in cusps:
        d = smin(d, blob(c, (0.98, 0.88, 0.98)), 0.2)
    for sx, sway in ((-1, 0.05), (1, 0.22)):
        pts = [(sx * 0.82, 0, -1.3), (sx * 1.12, 0.05, -2.4), (sx * 1.16 - sway, 0.1, -3.3), (sx * 0.98 - sway, 0.1, -3.85)]
        radii = [0.92, 0.68, 0.42, 0.17]
        root = limb(pts[0], pts[1], radii[0], radii[1])
        for i in (1, 2):
            root = smin(root, limb(pts[i], pts[i + 1], radii[i], radii[i + 1]), 0.5)
        d = smin(d, root, 0.35)
    # the shallow groove down the front of a molar
    groove = np.sqrt((x / 0.16) ** 2 + ((y + 1.95) / 0.2) ** 2 + ((z - 1.45) / 0.8) ** 2) - 1
    d = -smin(-d, groove * 0.16, 0.3)
    v, f, _, _ = marching_cubes(d, 0, spacing=(step,) * 3)
    v += (xs[0], ys[0], zs[0])
    return v, f[:, ::-1]


TOOTH_V, TOOTH_F = tooth_shape()


def tooth(mood, at, turn):
    root = empty(*at, rot=(0, 0, turn))
    body = mesh(TOOTH_V.tolist(), TOOTH_F.tolist(), ENAMEL, root)
    mod = body.modifiers.new("smooth", "SMOOTH")
    mod.factor, mod.iterations = 0.5, 8
    tone = body.data.color_attributes.new("tone", "FLOAT_COLOR", "POINT")
    crown, ivory = np.array(linear("#f6efe2")), np.array(linear("#e8d3b0"))
    line = -1.25 + 0.28 * np.cos(TOOTH_V[:, 0] * 1.7)
    k = np.clip((line - TOOTH_V[:, 2]) / 0.55 + 0.5, 0, 1)[:, None]
    k = k * k * (3 - 2 * k)
    tone.data.foreach_set("color", (crown * (1 - k) + ivory * k).astype(np.float32).ravel())
    tree = BVHTree.FromPolygons(TOOTH_V.tolist(), TOOTH_F.tolist())

    def on_face(x, z, lift=0.0):
        p, normal, _, _ = tree.ray_cast(Vector((x, -5, z)), Vector((0, 1, 0)))
        return p + normal * lift * (1 if normal.y < 0 else -1), normal

    def stroke(pts, r):
        tube([on_face(x, z, 0.02)[0] for x, z in pts], r, SOFT_BLACK, root, radii=[0.45] + [1] * (len(pts) - 2) + [0.45])

    for sx in (-1, 1):
        if mood == "happy":
            stroke([(sx * 0.78 + 0.3 * math.cos(a), 0.3 + 0.3 * math.sin(a)) for a in np.linspace(0.1, math.pi - 0.1, 7)], 0.075)
            continue
        p, _ = on_face(sx * 0.78, 0.42)
        ball(p, (0.235, 0.15, 0.32), BLACK, root)
        lift = {"guilty": 0.13 if sx > 0 else 0, "sad": 0}[mood]
        slope = {"guilty": 0.05, "sad": -0.2}[mood]
        stroke([(sx * 0.78 + t * 0.32, 1.02 + lift + 0.09 * (1 - t * t) + slope * t * sx) for t in np.linspace(-1, 1, 6)], 0.06)
    if mood == "guilty":
        stroke([(-0.42, -0.78), (-0.15, -0.86), (0.2, -0.85), (0.5, -0.68)], 0.06)
    else:
        bend = -0.3 if mood == "happy" else 0.26
        stroke([(t * 0.55, -0.55 + bend * (1 - t * t)) for t in np.linspace(-1, 1, 7)], 0.07)
    return root


# ---------- the set ----------
def backdrop():
    depth, r, verts, faces = 7.0, 4.0, [], []
    profile = [(-14, FLOOR)] + [
        (depth - r + r * math.sin(a), FLOOR + r - r * math.cos(a)) for a in np.linspace(0, math.pi / 2, 24)
    ] + [(depth, 22)]
    for x in (-30, 6 * W + 30):
        verts += [(x, y, z) for y, z in profile]
    k = len(profile)
    faces = [(i, i + 1, i + 1 + k, i + k) for i in range(k - 1)]
    m = material("backdrop", rough=0.75)
    n, l = m.node_tree.nodes, m.node_tree.links
    geo, sep, mix = n.new("ShaderNodeNewGeometry"), n.new("ShaderNodeSeparateXYZ"), n.new("ShaderNodeMix")
    first, last, add = (n.new("ShaderNodeMath") for _ in range(3))
    first.operation, first.inputs[1].default_value = "LESS_THAN", W / 2
    last.operation, last.inputs[1].default_value = "GREATER_THAN", 4.5 * W
    mix.data_type = "RGBA"
    mix.inputs["A"].default_value, mix.inputs["B"].default_value = BLUSH, PINK
    l.new(geo.outputs["Position"], sep.inputs["Vector"])
    for node in (first, last):
        l.new(sep.outputs["X"], node.inputs[0])
        l.new(node.outputs[0], add.inputs[0 if node is first else 1])
    l.new(add.outputs[0], mix.inputs["Factor"])
    l.new(mix.outputs["Result"], n["Principled BSDF"].inputs["Base Color"])
    n["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0.15
    mesh(verts, faces, m)


def strip(y, z, target, width, watts, reflected=True):
    """A softbox as long as the whole set, so light matches from slide to slide."""
    d = bpy.data.lights.new("strip", "AREA")
    d.shape, d.size, d.size_y, d.energy = "RECTANGLE", 6 * W + 40, width, watts
    o = bpy.data.objects.new("strip", d)
    scene.collection.objects.link(o)
    o.location, o.visible_glossy = (2.5 * W, y, z), reflected
    o.rotation_euler = (Vector(target) - Vector((0, y, z))).to_track_quat("-Z", "Y").to_euler()


def lights():
    strip(-7, 11, (0, 0, 0), 4, 4100)
    strip(-13, 1, (0, 0, 0), 5, 1000, reflected=False)
    strip(3, 13, (0, 0, 0), 1.5, 900)
    d = bpy.data.lights.new("sun", "SUN")
    d.energy, d.angle = 1.5, math.radians(14)
    o = bpy.data.objects.new("sun", d)
    scene.collection.objects.link(o)
    o.rotation_euler = Vector((0.55, 0.62, -1)).to_track_quat("-Z", "Y").to_euler()
    scene.world = bpy.data.worlds.new("world")
    scene.world.use_nodes = True
    bg = scene.world.node_tree.nodes["Background"]
    bg.inputs[0].default_value, bg.inputs[1].default_value = (1, 0.97, 0.98, 1), 0.28


TIP = 5 * W - 1.35


def nose():
    n, m, start = 500, 40, -2.0
    verts, faces = [], []
    for i in range(n + 1):
        t = i / n
        x = start + (TIP - start) * t
        r = NOSE_R * (1 + 0.02 * math.sin(x * 1.3) + 0.012 * math.sin(x * 3.1))
        r *= math.sqrt(max(1e-4, 1 - max(0, (x - TIP + 0.24) / 0.24) ** 2))
        verts += [(x, r * math.cos(a), r * math.sin(a)) for a in np.linspace(0, 2 * math.pi, m, endpoint=False)]
    for i in range(n):
        for j in range(m):
            k = (j + 1) % m
            faces.append((i * m + j, i * m + k, (i + 1) * m + k, (i + 1) * m + j))
    mesh(verts, faces, WOOD)
    # a small sprig near the tip: this lie has been growing a while
    x = TIP - 1.5
    tube([(x, 0, 0.2), (x + 0.1, 0, 0.6), (x + 0.32, 0, 0.95)], 0.045, WOOD, radii=[1.3, 1, 0.6])
    for px, pz, turn, size in ((x + 0.3, 0.92, 0.75, 1.0), (x + 0.1, 0.6, 2.5, 0.75)):
        verts, faces, a, b = [], [], 18, 8
        for i in range(a + 1):
            t = i / a
            half = 0.27 * math.sin(math.pi * t**0.8) * (1 - 0.25 * t)
            for j in range(b + 1):
                s = j / b * 2 - 1
                verts.append((t * 1.05, s * half * 0.75, 0.16 * math.sin(t * 2.6) + abs(s) * half * 0.55))
        for i in range(a):
            for j in range(b):
                k = i * (b + 1) + j
                faces.append((k, k + 1, k + b + 2, k + b + 1))
        leaf = mesh(verts, faces, LEAF)
        leaf.location, leaf.scale = (px, 0, pz), (size,) * 3
        leaf.rotation_euler = (math.radians(55), -turn, 0)


def floss(x):
    g = empty(x, 0, NOSE_R, (0, 0, math.radians(-16)))
    rounded((2.5, 1.15, 1.95), 0.3, (0, 0, 0.975), TEAL_M, g)
    rounded((2.52, 1.17, 1.0), 0.3, (0, 0, 2.27), WHITE, g)
    words("floss", 0.86, (0, -0.585, 1.02), WHITE, g)
    seal = rounded((1.5, 0.03, 0.5), 0.012, (0.42, -0.6, 1.86), PINK_M, g)
    seal.rotation_euler = (0, math.radians(7), 0)
    words("SEALED", 0.27, (0.42, -0.62, 1.86), WHITE, g, 0.004, (math.pi / 2, math.radians(7), 0))
    # cobweb between the box and the nose
    o = Vector((x - 1.22, -0.12, NOSE_R + 0.02))
    angles = [math.radians(a) for a in (4, 24, 46, 68, 87)]
    lengths = [2.2, 2.0, 2.05, 2.15, 2.3]

    def at(i, r):
        return o + Vector((-math.cos(angles[i]) * r, 0, math.sin(angles[i]) * r))

    for i, r in enumerate(lengths):
        tube([o, at(i, r)], 0.013, SILK, smooth=False)
    for r in (0.4, 0.72, 1.05, 1.4, 1.78):
        for i in range(4):
            a, b = at(i, r), at(i + 1, r)
            tube([a, (a + b) / 2 * 0.9 + o * 0.1, b], 0.01, SILK)


def spider(x):
    z = -1.75
    tube([(x, 0, -0.2), (x, 0, z + 0.2)], 0.011, SILK, smooth=False)
    fuzz = material("fuzz", linear("#24121b"), 0.6, bump=1, bump_scale=30)
    ball((x, 0.1, z), (0.34, 0.34, 0.36), fuzz)
    ball((x, -0.18, z - 0.32), 0.23, fuzz)
    for sx in (-1, 1):
        ball((x + sx * 0.1, -0.36, z - 0.27), 0.095, WHITE)
        ball((x + sx * 0.09, -0.44, z - 0.29), 0.048, BLACK)
        for i, a in enumerate((0.75, 0.3, -0.15, -0.6)):
            tube(
                [(x + sx * 0.12, -0.05, z - 0.18), (x + sx * 0.5, -0.1, z + a * 0.75 + 0.12),
                 (x + sx * 0.72, -0.12, z + a * 0.8), (x + sx * (0.78 - i * 0.03), -0.14, z + a * 0.8 - 0.42)],
                0.034, fuzz, radii=[1.2, 1, 0.8, 0.4])


def stopwatch(x):
    g = empty(x, 0, NOSE_R + 1.72, (0, 0, math.radians(-13)))
    disc(1.75, 0.62, (0, 0, 0), CHROME, g, 0.16)
    bpy.ops.mesh.primitive_torus_add(major_radius=1.56, minor_radius=0.13, major_segments=128, minor_segments=24,
                                     location=(0, -0.31, 0), rotation=(math.pi / 2, 0, 0))
    finish(bpy.context.object, CHROME, g)
    disc(1.5, 0.05, (0, -0.3, 0), PAPER, g)
    wedge = [(0, -0.332, 0)] + [(0.8 * math.sin(a), -0.332, 0.8 * math.cos(a)) for a in np.linspace(0, math.radians(114), 60)]
    mesh(wedge, [(0, i, i + 1) for i in range(1, 60)], PINK_M, g)
    for i in range(60):
        a, big = math.radians(i * 6), i % 5 == 0
        r1, r2 = (1.24 if big else 1.31), 1.39
        tube([(r1 * math.sin(a), -0.335, r1 * math.cos(a)), (r2 * math.sin(a), -0.335, r2 * math.cos(a))],
             0.02 if big else 0.009, SOFT_BLACK, g, smooth=False)
    for n in (15, 30, 45, 60):
        a = math.radians(n * 6)
        words(str(n), 0.34, (1.03 * math.sin(a), -0.345, 1.03 * math.cos(a)), SOFT_BLACK, g, 0.003)
    a = math.radians(114)
    d = Vector((math.sin(a), 0, math.cos(a)))
    tube([d * -0.32 + Vector((0, -0.38, 0)), d * 1.2 + Vector((0, -0.38, 0))], 0.035, SOFT_BLACK, g,
         radii=[1.4, 0.5], smooth=False)
    disc(0.1, 0.08, (0, -0.39, 0), CHROME, g, 0.02)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.2, depth=0.5, location=(0, 0, 1.9))
    finish(bpy.context.object, STEEL, g)
    for i in range(28):
        a = i / 28 * 2 * math.pi
        tube([(0.31 * math.cos(a), 0.31 * math.sin(a), 2.08), (0.31 * math.cos(a), 0.31 * math.sin(a), 2.42)], 0.03, CHROME, g, smooth=False)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.31, depth=0.36, location=(0, 0, 2.25))
    finish(bpy.context.object, CHROME, g, smooth=False)
    button = rounded((0.34, 0.3, 0.42), 0.08, (1.36, 0, 1.36), CHROME, g)
    button.rotation_euler = (0, math.radians(45), 0)


def wrapper(loc, rot, colour, size=1.0):
    """A twisted foil sweet wrapper, creased and a little deflated."""
    nu, nv, verts, faces = 150, 120, [], []
    ph = [random.uniform(0, 6.28) for _ in range(6)]
    for i in range(nu + 1):
        u = i / nu * 2 - 1
        a = abs(u)
        body = 0.33 * math.sqrt(max(0, 1 - (a / 0.62) ** 4)) if a < 0.62 else 0
        fan = 0.4 * max(0, (a - 0.56) / 0.44) ** 0.75
        half = max(0.07, body, fan)
        flat = max(0.055, body * 0.72) if a < 0.6 else 0.055
        pleat = 0.05 + 0.1 * min(1, max(0, (a - 0.35) / 0.3))
        for j in range(nv):
            v = j / nv * 2 * math.pi
            crease = pleat * abs(math.sin(v * 5 + ph[0] + u * 2)) + 0.035 * abs(math.sin(u * 17 + 3 * math.sin(v * 2 + ph[1])))
            crease += 0.03 * abs(math.sin(u * 9 + v * 3 + ph[2]))
            y = flat * (1 - crease) * math.sin(v)
            if a > 0.6:
                y += 0.09 * (a - 0.56) / 0.44 * math.sin(math.cos(v) * 9 + ph[3])
            x = u * 0.98 + (0.05 * math.sin(math.cos(v) * 14 + ph[4]) * math.copysign(1, u) if a > 0.9 else 0)
            verts.append((x, y, half * (1 - crease * 0.8) * math.cos(v)))
    for i in range(nu):
        for j in range(nv):
            k = (j + 1) % nv
            faces.append((i * nv + j, i * nv + k, (i + 1) * nv + k, (i + 1) * nv + j))
    o = mesh(verts, faces, FOILS[colour])
    o.location, o.rotation_euler, o.scale = loc, rot, (size,) * 3


FOILS = [material(f"foil{i}", linear(c), 0.24, 0.85, bump=0.35, bump_scale=6)
         for i, c in enumerate(("#e0218f", "#1796b4", "#e2a63a", "#7c2f9e"))]


def sweets(x):
    rows = [(4, 0.0), (3, 0.52), (2, 1.04), (1, 1.56)]
    n = 0
    for count, z in rows:
        for i in range(count):
            wrapper((x + (i - (count - 1) / 2) * 1.5 + random.uniform(-0.05, 0.05), random.uniform(-0.12, 0.12), NOSE_R + 0.27 + z),
                    (random.uniform(-0.25, 0.25), random.uniform(-0.12, 0.12), random.uniform(-0.3, 0.3)), (n * 3 + count) % 4)
            n += 1
    wrapper((x + 3.1, -1.6, FLOOR + 0.27), (1.35, 0.0, -0.5), 1)


def phone(x):
    g = empty(x, 0, NOSE_R, (math.radians(-3), 0, math.radians(-14)))
    g.scale = (0.88,) * 3
    rounded((2.66, 0.3, 4.9), 0.14, (0, 0, 2.45), STEEL, g)
    # rounded screen drawn as a flat outline so its corners match the case
    def panel(w, h, r, y, mat):
        pts = []
        for cx, cz, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
            for a in np.linspace(math.radians(a0), math.radians(a0 + 90), 14):
                pts.append((cx * (w / 2 - r) + r * math.cos(a), y, 2.45 + cz * (h / 2 - r) + r * math.sin(a)))
        o = mesh(pts, [tuple(range(len(pts)))[::-1]], mat, g)
        uv = o.data.uv_layers.new()
        for loop in o.data.loops:
            p = pts[loop.vertex_index]
            uv.data[loop.index].uv = (p[0] / w + 0.5, (p[2] - 2.45) / h + 0.5)
    panel(2.56, 4.8, 0.2, -0.152, BLACK)
    panel(2.38, 4.62, 0.16, -0.156, picture("screen", OUT / "screen.png"))


def dental_mirror(x, z):
    g = empty(x, -0.1, z, (0, 0, math.radians(-8)))
    disc(1.72, 0.2, (0, 0.06, 0), CHROME, g, 0.08)
    bpy.ops.mesh.primitive_torus_add(major_radius=1.64, minor_radius=0.11, major_segments=128, minor_segments=24,
                                     location=(0, -0.05, 0), rotation=(math.pi / 2, 0, 0))
    finish(bpy.context.object, CHROME, g)
    pts = [(1.58 * math.cos(a), -0.075, 1.58 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 96, endpoint=False)]
    glass = mesh(pts, [tuple(range(96))[::-1]], picture("mirror", OUT / "happy.png"), g)
    uv = glass.data.uv_layers.new()
    for loop in glass.data.loops:
        p = pts[loop.vertex_index]
        uv.data[loop.index].uv = (p[0] / 3.16 + 0.5, p[2] / 3.16 + 0.5)
    a, b, c, e = Vector((1.1, 0.1, -1.25)), Vector((1.5, 0.1, -1.75)), Vector((1.95, 0, -2.7)), Vector((3.6, -0.2, -7.2))
    tube([a, b, c], 0.09, CHROME, g)
    tube([c, c.lerp(e, 0.06), c.lerp(e, 0.1), e], 0.2, STEEL, g, radii=[0.5, 0.9, 1, 1], smooth=False)
    for i in range(16):
        p = c.lerp(e, 0.16 + i * 0.035)
        q = c.lerp(e, 0.16 + i * 0.035 + 0.012)
        tube([p, q], 0.225, CHROME, g, smooth=False)


# ---------- camera and rendering ----------
def setup():
    scene.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for kind in ("OPTIX", "CUDA"):
        try:
            prefs.compute_device_type = kind
            prefs.get_devices()
        except TypeError:
            continue
        if any(d.type == kind for d in prefs.devices):
            for d in prefs.devices:
                d.use = d.type == kind
            scene.cycles.device = "GPU"
            break
    scene.cycles.samples, scene.cycles.use_denoising = SAMPLES, True
    scene.cycles.max_bounces = 8
    scene.view_settings.view_transform = "Standard"
    scene.render.image_settings.file_format = "PNG"


def shoot(path, x, size, res, up=2.15):
    cam = bpy.data.cameras.new("cam")
    cam.type, cam.ortho_scale, cam.clip_end = "ORTHO", size, 200
    o = bpy.data.objects.new("cam", cam)
    scene.collection.objects.link(o)
    aim = Vector((x, 0, up))
    o.location = aim + Vector((0, -40 * math.cos(TILT), 40 * math.sin(TILT)))
    o.rotation_euler = (math.pi / 2 - TILT, 0, 0)
    scene.camera = o
    scene.render.resolution_x, scene.render.resolution_y = res
    scene.render.resolution_percentage = SCALE
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)


def portrait(mood, path):
    """The tooth on its own: the caller photo on the phone and the reflection in the mirror."""
    g = tooth(mood, (0, 0, 0), 0)
    shoot(path, 0, 5.6 if mood == "happy" else 7.4, (700, 700), 0.35 if mood == "happy" else -0.6)
    for o in [g, *g.children_recursive]:
        bpy.data.objects.remove(o)


def screen():
    """Draws the phone's missed-call screen around the sad portrait."""
    from PIL import Image, ImageDraw, ImageFont

    w, h = 952, 1848
    img = Image.new("RGB", (w, h), "#a3005f")
    d = ImageDraw.Draw(img)
    for y in range(h):
        k = y / h
        d.line([(0, y), (w, y)], fill=(int(214 - 100 * k), int(20 - 16 * k), int(132 - 60 * k)))
    face = Image.open(OUT / "sad.png").convert("RGB").resize((560, 560))
    mask = Image.new("L", (1120, 1120), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, 1119, 1119), fill=255)
    img.paste(face, (196, 330), mask.resize((560, 560)))
    d.rounded_rectangle((366, 46, 586, 100), 27, fill="#12060c")

    def line(text, y, size):
        d.text((w / 2, y), text, font=ImageFont.truetype(FONT, size), fill="white", anchor="mm")

    line("Your tooth", 1040, 112)
    line("14 missed calls", 1190, 84)
    d.rounded_rectangle((226, 1420, 726, 1580), 80, fill="#ffffff")
    d.text((w / 2, 1500), "Call back", font=ImageFont.truetype(FONT, 76), fill="#a3005f", anchor="mm")
    img.save(OUT / "screen.png")


OUT.mkdir(parents=True, exist_ok=True)
setup()
backdrop()
lights()
if 4 in SLIDES or 5 in SLIDES:
    portrait("sad", OUT / "sad.png")
    portrait("happy", OUT / "happy.png")
    screen()
nose()
tooth("guilty", (-2.35, 1.3, 0), math.radians(40))
floss(W + 1.0)
spider(W + 3.3)
stopwatch(2 * W + 1.0)
sweets(3 * W + 0.1)
phone(4 * W + 1.0)
dental_mirror(5 * W + 1.35, 0)
for i in SLIDES:
    shoot(OUT / f"scene-{i + 1}.png", i * W, 13.5, (1080, 1350))
