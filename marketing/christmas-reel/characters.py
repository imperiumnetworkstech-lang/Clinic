"""Santa, the toothbrush and the render settings shared by the Christmas reel.

Needs Python 3.13 with: pip install bpy scikit-image
Used by scene.py.
"""

import copy
import math
import random

import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
from skimage.measure import marching_cubes

FPS = 24

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
random.seed(7)


def linear(hex_colour):
    c = [int(hex_colour[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    return (*[v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c], 1)


# ---------------------------------------------------------------- materials
def material(name, colour="#ffffff", rough=0.4, metal=0.0, coat=0.0, sss=0.0, bump=0.0,
             bump_scale=8.0, stretch=(1, 1, 1), sheen=0.0, glow=0.0, tone=False):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    b = n["Principled BSDF"]
    b.inputs["Base Color"].default_value = linear(colour)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = 0.08
    b.inputs["Subsurface Weight"].default_value = sss
    b.inputs["Subsurface Radius"].default_value = (0.6, 0.25, 0.15)
    b.inputs["Subsurface Scale"].default_value = 0.2
    b.inputs["Sheen Weight"].default_value = sheen
    b.inputs["Sheen Roughness"].default_value = 0.35
    if glow:
        b.inputs["Emission Color"].default_value = linear(colour)
        b.inputs["Emission Strength"].default_value = glow
    if tone:
        a = n.new("ShaderNodeVertexColor")
        a.layer_name = "tone"
        l.new(a.outputs["Color"], b.inputs["Base Color"])
    if bump:
        noise, bn = n.new("ShaderNodeTexNoise"), n.new("ShaderNodeBump")
        tc, mp = n.new("ShaderNodeTexCoord"), n.new("ShaderNodeMapping")
        mp.inputs["Scale"].default_value = stretch
        noise.inputs["Scale"].default_value = bump_scale
        noise.inputs["Detail"].default_value = 5
        bn.inputs["Strength"].default_value = bump
        bn.inputs["Distance"].default_value = 0.04
        l.new(tc.outputs["Object"], mp.inputs["Vector"])
        l.new(mp.outputs["Vector"], noise.inputs["Vector"])
        l.new(noise.outputs["Fac"], bn.inputs["Height"])
        l.new(bn.outputs["Normal"], b.inputs["Normal"])
    return m


def wood(dark, light, scale):
    m = material("wood", rough=0.4, coat=0.2)
    n, l = m.node_tree.nodes, m.node_tree.links
    b = n["Principled BSDF"]
    tc, mp = n.new("ShaderNodeTexCoord"), n.new("ShaderNodeMapping")
    grain, ramp = n.new("ShaderNodeTexNoise"), n.new("ShaderNodeValToRGB")
    mp.inputs["Scale"].default_value = scale
    grain.inputs["Scale"].default_value, grain.inputs["Detail"].default_value = 2.0, 8
    grain.inputs["Distortion"].default_value = 0.6
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[1].position = 0.3, 0.7
    ramp.color_ramp.elements[0].color, ramp.color_ramp.elements[1].color = linear(dark), linear(light)
    l.new(tc.outputs["Object"], mp.inputs["Vector"])
    l.new(mp.outputs["Vector"], grain.inputs["Vector"])
    l.new(grain.outputs["Fac"], ramp.inputs["Fac"])
    l.new(ramp.outputs["Color"], b.inputs["Base Color"])
    return m


SKIN = material("skin", rough=0.42, sss=0.25, bump=0.05, bump_scale=30, tone=True)
CHEEK = material("cheek", "#ea8a72", 0.42, sss=0.3)
LID = material("lid", "#e9a98a", 0.45, sss=0.2)
NOSE = material("nose", "#e0755f", 0.36, sss=0.35, coat=0.15)
BEARD = material("beard", "#f7f3ee", 0.62, sss=0.12, bump=0.55, bump_scale=9, stretch=(5, 5, 0.9), sheen=0.3)
FUR = material("fur", "#fffdfa", 0.8, sheen=0.4, glow=0.22)
RED = material("red velvet", "#c0101f", 0.7, sheen=0.8, bump=0.12, bump_scale=60)
PINK = material("pink velvet", "#e0218f", 0.65, sheen=0.7, bump=0.1, bump_scale=60)
GREEN = material("green wool", "#1f5a3a", 0.8, sheen=0.5, bump=0.5, bump_scale=40)
BLACK = material("black", "#120a0c", 0.12, coat=1)
SOFT_BLACK = material("soft black", "#1c0c14", 0.45)
EYE = material("eye", "#fdfbf8", 0.08, coat=1)
IRIS = material("iris", "#5b3417", 0.15, coat=1)
GOLD = material("gold", "#e2a63a", 0.2, 1)
LEATHER = material("leather", "#17100e", 0.35, coat=0.3, bump=0.2, bump_scale=30)
MOUTH = material("mouth", "#4a0f14", 0.5)
TONGUE = material("tongue", "#d2606a", 0.35, sss=0.2)
TEETH = material("teeth", "#fbf8f2", 0.12, coat=1, sss=0.08)
ENAMEL = material("enamel", rough=0.22, coat=0.8, sss=0.18, bump=0.12, bump_scale=3, tone=True)
WHITE = material("white", "#f8f5f2", 0.25, coat=0.5)
TEAL = material("teal", "#0a8fae", 0.25, coat=0.6)
FOAM = material("foam", "#ffffff", 0.35, sss=0.35, coat=0.3)
PINK_PLASTIC = material("pink plastic", "#d2027f", 0.25, coat=0.7)
MILK = material("milk", "#fffaf0", 0.2, sss=0.3)
COOKIE = material("cookie", "#c98a49", 0.8, bump=0.9, bump_scale=9)
CHOC = material("chocolate", "#3a1c0f", 0.3, coat=0.3)
PINE = material("pine", "#16452f", 0.8, bump=1.0, bump_scale=14)
WALL = material("wall", "#12444c", 0.85)
TABLE = wood("#5a2f17", "#a4663a", (0.35, 3, 3))


# ---------------------------------------------------------------- shapes
def finish(obj, mat, parent=None):
    obj.data.materials.clear()
    obj.data.materials.append(mat)
    if obj.type == "MESH":
        obj.data.polygons.foreach_set("use_smooth", [True] * len(obj.data.polygons))
    if parent:
        obj.parent = parent
    return obj


def empty(loc=(0, 0, 0), parent=None):
    e = bpy.data.objects.new("group", None)
    scene.collection.objects.link(e)
    e.location, e.parent = loc, parent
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


def box(size, radius, loc, mat, parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object
    o.data.transform(Matrix.Diagonal((*size, 1)))
    mod = o.modifiers.new("bevel", "BEVEL")
    mod.width, mod.segments = radius, 6
    finish(o, mat, parent)
    o.modifiers.new("normals", "WEIGHTED_NORMAL")
    return o


def ring(loc, radii, thick, mat, parent=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=1, minor_radius=thick, major_segments=72, minor_segments=20)
    o = bpy.context.object
    for v in o.data.vertices:
        a = math.atan2(v.co.y, v.co.x)
        out = math.hypot(v.co.x, v.co.y) - 1
        v.co.x, v.co.y = math.cos(a) * (radii[0] + out), math.sin(a) * (radii[1] + out)
    o.location = loc
    return finish(o, mat, parent)


def tube(points, r, mat, parent=None, radii=None, smooth=True):
    c = bpy.data.curves.new("tube", "CURVE")
    c.dimensions, c.bevel_depth, c.bevel_resolution, c.use_fill_caps = "3D", r, 8, True
    s = c.splines.new("NURBS" if smooth else "POLY")
    s.points.add(len(points) - 1)
    s.points.foreach_set("co", [v for p in points for v in (*p, 1)])
    for i, p in enumerate(s.points):
        p.radius = radii[i] if radii else 1
    if smooth:
        s.order_u, s.use_endpoint_u, s.resolution_u = min(4, len(points)), True, 14
    o = bpy.data.objects.new("tube", c)
    scene.collection.objects.link(o)
    return finish(o, mat, parent)


FUR_SCALE = 0.45  # the Santas are about a third of their modelled size


def fur(obj, count, length):
    """Short soft hair, for the trim, cuffs and pompoms. Hair ignores the owner's scale, so it is sized here."""
    length *= FUR_SCALE
    mod = obj.modifiers.new("fur", "PARTICLE_SYSTEM")
    s = mod.particle_system.settings
    s.type, s.count, s.hair_length, s.hair_step = "HAIR", count, length, 3
    s.brownian_factor, s.render_step, s.display_step = length * 0.55, 3, 3
    s.child_type, s.rendered_child_count, s.child_radius = "INTERPOLATED", 9, 0.06 * FUR_SCALE
    s.roughness_1, s.roughness_endpoint = 0.02, 0.03
    s.root_radius, s.tip_radius, s.radius_scale = 0.6, 0.15, 0.012 * FUR_SCALE
    return obj


def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


class Clay:
    """Blends simple shapes into one smooth sculpted surface."""

    def __init__(self, low, high, step):
        self.low, self.step = np.array(low), step
        axes = [np.arange(a, b, step) for a, b in zip(low, high)]
        self.x, self.y, self.z = np.meshgrid(*axes, indexing="ij")
        self.d = np.full(self.x.shape, 9.0)

    def blob(self, c, r):
        q = np.sqrt(sum(((g - o) / s) ** 2 for g, o, s in zip((self.x, self.y, self.z), c, r)))
        return (q - 1) * min(r)

    def limb(self, a, b, ra, rb):
        a, b = np.array(a, float), np.array(b, float)
        ab = b - a
        p = (self.x - a[0], self.y - a[1], self.z - a[2])
        t = np.clip(sum(g * v for g, v in zip(p, ab)) / max(ab.dot(ab), 1e-6), 0, 1)
        return np.sqrt(sum((g - t * v) ** 2 for g, v in zip(p, ab))) - (ra + (rb - ra) * t)

    def add(self, d, k):
        self.d = smin(self.d, d, k)

    def cut(self, d, k):
        self.d = -smin(-self.d, d, k)

    def lock(self, pts, radii, k):
        """One tapered, curved lock of hair."""
        for i in range(len(pts) - 1):
            self.add(self.limb(pts[i], pts[i + 1], radii[i], radii[i + 1]), k)

    def surface(self):
        v, f, _, _ = marching_cubes(self.d, 0, spacing=(self.step,) * 3)
        return v + self.low, f[:, ::-1]

    def build(self, mat, parent=None):
        v, f = self.surface()
        o = mesh(v.tolist(), f.tolist(), mat, parent)
        mod = o.modifiers.new("smooth", "SMOOTH")
        mod.factor, mod.iterations = 0.5, 3
        return o


def paint(obj, colours):
    layer = obj.data.color_attributes.new("tone", "FLOAT_COLOR", "POINT")
    layer.data.foreach_set("color", colours.astype(np.float32).ravel())


def curl(a, b, side, bend, n=6):
    """Points from a to b that swing sideways like a wave of hair."""
    a, b = np.array(a, float), np.array(b, float)
    return [tuple(a + (b - a) * t + np.array([side * bend * math.sin(t * math.pi * 1.5), 0, 0])) for t in np.linspace(0, 1, n)]


# ---------------------------------------------------------------- Santa
class Santa:
    def __init__(self):
        self.root = empty((0, 2.2, 0))
        self.body = empty(parent=self.root)
        ball((0, 0, 0.55), (1.95, 1.5, 2.35), RED, self.body)
        ring((0, 0, 0.62), (1.95, 1.5), 0.17, LEATHER, self.body)
        buckle = empty((0, -1.63, 0.62), self.body)
        for x, z, w, h in ((-0.33, 0, 0.12, 0.62), (0.33, 0, 0.12, 0.62), (0, 0.27, 0.72, 0.12), (0, -0.27, 0.72, 0.12)):
            box((w, 0.12, h), 0.04, (x, 0, z), GOLD, buckle)
        front = [(0, -1.5 * math.sqrt(max(0, 1 - ((z - 0.55) / 2.35) ** 2)) - 0.02, z) for z in np.linspace(0.85, 1.75, 7)]
        fur(self.solid(tube(front, 0.17, FUR, self.body)), 1500, 0.09)

        for x in (-0.72, 0.72):
            ball((x, 0, -1.2), (0.72, 0.78, 0.8), RED, self.root)
            fur(ring((x, 0, -1.55), (0.52, 0.55), 0.17, FUR, self.root), 1500, 0.09)
            ball((x, -0.22, -1.72), (0.56, 0.86, 0.34), LEATHER, self.root)

        self.head = empty((0, -0.15, 3.45), self.root)
        self.face()
        self.hair()
        self.hat()
        for x in (-1.2, 1.2):
            ball((x, 0.05, 2.25), 0.52, RED, self.root)
        self.arms = [self.arm(-1), self.arm(1)]

    @staticmethod
    def solid(o):
        bpy.context.view_layer.objects.active = o
        o.select_set(True)
        bpy.ops.object.convert(target="MESH")
        o.select_set(False)
        return bpy.context.object

    def face(self):
        c = Clay((-1.4, -1.5, -1.4), (1.4, 1.3, 1.4), 0.04)
        c.add(c.blob((0, 0, 0.1), (1.0, 0.92, 1.12)), 0.01)
        c.add(c.blob((0, -0.1, -0.45), (0.86, 0.8, 0.62)), 0.25)
        for s in (-1, 1):
            c.add(c.blob((s * 0.5, -0.66, -0.13), (0.36, 0.3, 0.29)), 0.16)
            c.add(c.blob((s * 1.0, 0.08, 0.02), (0.13, 0.2, 0.26)), 0.08)
            c.cut(c.blob((s * 0.36, -0.98, 0.29), (0.25, 0.22, 0.24)), 0.1)
        v, _ = c.surface()
        o = c.build(SKIN, self.head)
        base, blush = np.array(linear("#f0b595")), np.array(linear("#e0644f"))
        d = np.sqrt((np.abs(v[:, 0]) - 0.56) ** 2 + (v[:, 1] + 0.85) ** 2 + (v[:, 2] + 0.12) ** 2)
        k = (np.clip(1 - d / 0.5, 0, 1) ** 1.3 * 0.75)[:, None]
        paint(o, base * (1 - k) + blush * k)
        ball((0, -1.05, 0.02), (0.25, 0.24, 0.22), NOSE, self.head)

        self.pupils, self.lids, self.brows, self.eye_parts, self.smiles = [], [], [], [], []
        for s in (-1, 1):
            eye = empty((s * 0.35, -0.74, 0.3), self.head)
            ball((0, 0, 0), 0.235, EYE, eye)
            look = empty(parent=eye)
            ball((0, -0.15, 0), (0.17, 0.092, 0.17), IRIS, look)
            ball((0, -0.2, 0), (0.118, 0.052, 0.118), BLACK, look)
            ball((-0.05, -0.238, 0.055), 0.036, EYE, look)
            ball((0.05, -0.236, -0.045), 0.018, EYE, look)
            self.pupils.append(look)
            lid = ball((0, 0, 0), 0.27, LID, eye)
            top = [p.index for p in lid.data.polygons if p.center.z < 0]
            import bmesh

            bm = bmesh.new()
            bm.from_mesh(lid.data)
            bm.faces.ensure_lookup_table()
            bmesh.ops.delete(bm, geom=[bm.faces[i] for i in top], context="FACES")
            bm.to_mesh(lid.data)
            bm.free()
            lid.modifiers.new("thick", "SOLIDIFY").thickness = 0.05
            self.lids.append(lid)
            self.eye_parts += [o for o in eye.children_recursive if o.type == "MESH"]
            # round cheeks push the eyes into a smile; when he laughs the eyes close into arcs
            ball((s * 0.47, -0.82, -0.04), (0.29, 0.2, 0.22), CHEEK, self.head)
            arc = [(s * 0.36 + 0.2 * math.cos(a), -0.93 + 0.09 * math.cos(a) ** 2, 0.24 + 0.2 * math.sin(a)) for a in np.linspace(0.15, math.pi - 0.15, 7)]
            self.smiles.append(tube(arc, 0.048, SOFT_BLACK, self.head, [0.4, 1, 1, 1, 1, 1, 0.4]))
            brow = empty((s * 0.38, -0.95, 0.58), self.head)
            b = Clay((-0.45, -0.25, -0.25), (0.45, 0.25, 0.3), 0.022)
            for i in range(6):
                t = i / 5
                x = s * (-0.24 + 0.4 * t)
                b.lock([(x, 0.02, -0.02 + 0.07 * math.sin(t * 3)), (x + s * 0.12, 0, 0.06 + 0.05 * math.sin(t * 3)),
                        (x + s * 0.2, 0.03, 0.03)], (0.085, 0.075, 0.02), 0.03)
            b.build(BEARD, brow)
            self.brows.append(brow)

        # A wide laughing mouth: corners up, one smooth row of teeth, tongue at the bottom.
        self.mouth = empty((0, -1.07, -0.4), self.head)
        n = 28
        xs = [-1 + 2 * i / n for i in range(n + 1)]
        top = [(x * 0.52, 0.2 * x * x + 0.05 * (1 - x * x), 0.19 * x * x - 0.06) for x in xs]
        low = [(x * 0.52, 0.2 * x * x, 0.19 * x * x - 0.06 - 0.45 * math.sqrt(max(0, 1 - x * x))) for x in reversed(xs)]
        mesh(top + low, [tuple(range(2 * n + 2))[::-1]], MOUTH, self.mouth)
        band = [(x * 0.92, y - 0.02, z) for x, y, z in top] + [(x * 0.92, 0.2 * (x / 0.52) ** 2 - 0.02, 0.19 * (x / 0.52) ** 2 - 0.06 - 0.15 * (1 - (x / 0.52) ** 4)) for x, _, _ in reversed(top)]
        mesh(band, [tuple(range(2 * n + 2))[::-1]], TEETH, self.mouth)
        ball((0, 0.0, -0.4), (0.25, 0.05, 0.09), TONGUE, self.mouth)

    def hair(self):
        c = Clay((-1.75, -1.75, -2.75), (1.75, 1.0, 0.75), 0.036)
        rows = [(0.92, -0.18, 15, 0.21, 0.75), (0.8, -0.42, 13, 0.24, 1.25), (0.62, -0.62, 10, 0.26, 1.55)]
        for row, (rad, z0, n, thick, length) in enumerate(rows):
            for i in range(n):
                f = math.radians(-100 + 200 * i / (n - 1))
                sx, cy = math.sin(f), math.cos(f)
                drop = 0.42 * max(0, cy) ** 1.2
                a = (rad * sx, -0.2 - 0.66 * cy, z0 - drop)
                b = (rad * sx * (1.12 - 0.25 * row), -0.3 - (0.78 + 0.1 * row) * cy, z0 - drop - length * (0.5 + 0.5 * max(0, cy)))
                side = 1 if (i + row) % 2 else -1
                c.lock(curl(a, b, side, 0.09), (thick, thick * 1.05, thick * 0.95, thick * 0.75, thick * 0.5, thick * 0.12), 0.045)
        for s in (-1, 1):
            for i in range(4):
                y = 0.45 - i * 0.24
                c.lock(curl((s * 0.93, y, 0.6), (s * 1.08, y - 0.04, -0.5), s, 0.06), (0.16, 0.18, 0.18, 0.17, 0.13, 0.05), 0.045)
        c.cut(c.blob((0, -1.1, -0.6), (0.58, 0.62, 0.4)), 0.06)
        self.beard = c.build(BEARD, self.head)

        # Fills the gap below the moustache while the mouth is shut, and drops with the jaw.
        j = Clay((-0.75, -0.5, -0.6), (0.75, 0.5, 0.5), 0.03)
        for i in range(9):
            x = (i - 4) * 0.115
            j.lock(curl((x, -0.05 + 0.6 * x * x, 0.26), (x * 0.8, -0.06 + 0.4 * x * x, -0.38), 1 if i % 2 else -1, 0.03),
                   (0.12, 0.15, 0.15, 0.14, 0.1, 0.04), 0.04)
        self.jaw = empty((0, -0.98, -0.68), self.head)
        j.build(BEARD, self.jaw)

        m = Clay((-1.05, -1.5, -0.8), (1.05, -0.5, 0.15), 0.026)
        for s in (-1, 1):
            for i in range(6):
                t = i / 5
                y, z = -1.03 - 0.05 * math.sin(t * 3), -0.2 - 0.13 * t
                m.lock([(s * 0.03, y, z), (s * 0.25, y - 0.05, z - 0.05), (s * 0.5, y + 0.06, z - 0.13 + 0.04 * t),
                        (s * (0.76 - 0.05 * t), y + 0.18, z + 0.0 + 0.05 * t), (s * (0.9 - 0.1 * t), y + 0.24, z + 0.24)],
                       (0.1, 0.135, 0.125, 0.08, 0.02), 0.035)
        self.moustache = empty(parent=self.head)
        m.build(BEARD, self.moustache)

    def hat(self):
        self.cap = empty((0, 0.05, 0.93), self.head)
        self.cap.rotation_euler = (math.radians(-10), math.radians(-5), 0)
        fur(ring((0, 0, 0), (0.98, 0.93), 0.21, FUR, self.cap), 5000, 0.1)
        tube([(0, 0, -0.05), (0, 0.03, 0.55), (0.12, 0.1, 1.15), (0.6, 0.1, 1.62), (1.12, 0.02, 1.4), (1.36, -0.1, 0.85)],
             1.0, RED, self.cap, (1.0, 0.96, 0.72, 0.42, 0.24, 0.13))
        fur(ball((1.4, -0.12, 0.62), 0.24, FUR, self.cap), 2200, 0.11)

    def arm(self, s):
        sleeve = tube([(s * 1.3, 0, 2)] * 5, 1.0, RED, self.root, (0.5, 0.56, 0.5, 0.44, 0.43))
        hand = empty(parent=self.root)
        fur(ring((0, 0, 0), (0.36, 0.36), 0.15, FUR, hand), 2200, 0.09)
        g = Clay((-0.7, -0.7, -0.2), (0.7, 0.7, 1.1), 0.035)
        g.add(g.limb((0, 0, 0), (0, 0, 0.3), 0.27, 0.3), 0.01)
        g.add(g.blob((0, 0, 0.55), (0.36, 0.27, 0.4)), 0.12)
        g.add(g.limb((-s * 0.2, -0.1, 0.35), (-s * 0.4, -0.2, 0.68), 0.14, 0.13), 0.07)
        g.build(GREEN, hand)
        return s, sleeve, hand

    def reach(self, which, wrist, aim, lift=0.0):
        """Puts a hand at `wrist` (relative to Santa), pointing towards `aim`."""
        s, sleeve, hand = self.arms[which]
        shoulder, wrist = Vector((s * 1.2, 0.05, 2.25)), Vector(wrist)
        gap = wrist - shoulder
        bow = math.sqrt(max(0.05, 1.7 - min(1.6, gap.length_squared * 0.22)))
        elbow = shoulder + gap * 0.5 + Vector((s * 0.55 * bow, 0.1, -0.75 * bow + lift))
        pts = [shoulder, shoulder.lerp(elbow, 0.6), elbow, elbow.lerp(wrist, 0.55), wrist]
        # keep the sleeve outside the belly, or the arm seems to vanish
        belly, size = Vector((0, 0, 0.55)), Vector((2.25, 1.85, 2.5))
        for i in (1, 2, 3):
            d = pts[i] - belly
            depth = math.sqrt(sum((a / b) ** 2 for a, b in zip(d, size)))
            if depth < 1:
                pts[i] = belly + d / depth
        sleeve.data.splines[0].points.foreach_set("co", [v for p in pts for v in (*p, 1)])
        sleeve.data.update_tag()
        hand.location = wrist
        hand.rotation_mode = "QUATERNION"
        hand.rotation_quaternion = (Vector(aim) - wrist).to_track_quat("Z", "Y")

    def clone(self):
        """Another Santa sharing the same heavy shapes, posed on his own."""
        twins = {}
        for o in [self.root, *self.root.children_recursive]:
            t = o.copy()
            if o.type == "CURVE":
                t.data = o.data.copy()
            scene.collection.objects.link(t)
            twins[o] = t
        for o, t in twins.items():
            if o.parent in twins:
                t.parent = twins[o.parent]
        other = copy.copy(self)

        def swap(v):
            if isinstance(v, (list, tuple)):
                return type(v)(swap(i) for i in v)
            return twins.get(v, v) if isinstance(v, bpy.types.Object) else v

        for k, v in vars(self).items():
            setattr(other, k, swap(v))
        return other

    def express(self, t, look=0.0, down=0.0, mouth=0.9, nod=0.0, tilt=0.0, turn=0.0, blink=0.0, laugh=0.0):
        """A cheerful face. `laugh` closes the eyes into happy arcs; `blink` shifts when he blinks."""
        shut = math.exp(-((((t + blink) % 2.9 - 1.4) / 0.07) ** 2))
        for p, l, b, side in zip(self.pupils, self.lids, self.brows, (-1, 1)):
            p.rotation_euler = (down, 0, look)
            l.rotation_euler = (math.radians(-46 + 119 * shut), 0, 0)
            b.location.z = 0.66 + 0.03 * laugh
            b.rotation_euler = (0, side * 0.06, 0)
        for o in self.eye_parts:
            o.hide_render = laugh > 0.5
        for o in self.smiles:
            o.hide_render = laugh <= 0.5
        self.head.rotation_euler = (nod, tilt, turn)
        self.mouth.scale = (1, 1, mouth)
        self.jaw.location = (0, -0.8, -1.12)
        self.moustache.location.z = 0.05
        self.cap.rotation_euler = (math.radians(-10), math.radians(-5) + 0.4 * tilt, 0)


# ---------------------------------------------------------------- props and helpers
ENAMEL_PLAIN = material("enamel plain", "#fbf7ee", 0.25, coat=0.7, sss=0.15)


def brush(parent, size):
    """A toothbrush: the bristles face -y at the origin and the handle runs along +x."""
    g = empty(parent=parent)
    g.scale = (size,) * 3
    tube([(-0.42, 0.12, 0), (0.42, 0.12, 0)], 0.17, TEAL, g, smooth=False)
    tube([(0.3, 0.12, 0), (0.75, 0.14, 0), (1.1, 0.16, 0), (1.6, 0.2, 0), (2.5, 0.2, 0), (3.4, 0.16, 0)], 0.17, TEAL, g,
         [0.8, 0.45, 0.5, 1.05, 1.1, 0.9])
    for i in range(9):
        for j in range(3):
            x, z = -0.42 + i * 0.105, (j - 1) * 0.1
            tube([(x, 0.1, z), (x, -0.32 - (0.05 if i % 2 else 0), z)], 0.043, WHITE if i % 3 else PINK, g, smooth=False)
    return g



def area(loc, target, size, watts, colour):
    d = bpy.data.lights.new("area", "AREA")
    d.size, d.energy, d.color = size, watts, linear(colour)[:3]
    o = bpy.data.objects.new("area", d)
    scene.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    o.visible_camera = False
    return o


def spare(light, wall):
    """Keeps a rim light off the wall, where it would draw a hard beam."""
    c = bpy.data.collections.new("not lit")
    c.objects.link(wall)
    light.light_linking.receiver_collection = c
    c.collection_objects[0].light_linking.link_state = "EXCLUDE"


def ease(t, a, b):
    t = min(1, max(0, (t - a) / (b - a)))
    return t * t * (3 - 2 * t)


def spring(t, a, speed=11.0, damp=4.5):
    """0 before `a`, then overshoots and settles at 1."""
    return 0 if t < a else 1 - math.exp(-damp * (t - a)) * math.cos(speed * (t - a))


def mix(a, b, k):
    return tuple(x + (y - x) * k for x, y in zip(a, b))



def setup(samples, scale):
    scene.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "OPTIX"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type == "OPTIX"
    c = scene.cycles
    c.device, c.samples, c.use_denoising, c.denoiser = "GPU", samples, True, "OPTIX"
    c.use_adaptive_sampling, c.adaptive_threshold = True, 0.03
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces = 6, 2, 3, 6
    c.caustics_reflective = c.caustics_refractive = False
    c.sample_clamp_indirect = 4
    scene.render.use_persistent_data = True
    scene.render.resolution_x, scene.render.resolution_y = 1080, 1920
    scene.render.resolution_percentage = scale
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.view_settings.exposure = 0.45
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 96
