"""Renders the 3D frames of the Christmas reel: little Santas fix a giant tooth.

Needs Python 3.13 with: pip install bpy scikit-image
Usage: python scene.py <out dir> <first frame> <last frame> [step] [samples] [scale %]
Frames that already exist are skipped, so a stopped render carries on where it left off.
"""

import json
import math
import random
import sys
from pathlib import Path

import bpy
import numpy as np
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector
from mathutils.bvhtree import BVHTree

import characters as c

FIXED, FPS = 6.2, c.FPS
POND = (0.5, -5.0, 3.5, 1.25)  # centre x and y, half width, half depth
WATER_LEVEL = -0.16  # the second when the tooth is repaired
SIZE = 0.35  # a Santa's size next to the tooth
CAVITY = (-1.2, 0.95)  # on the tooth's own front, x and z
LIFT = 3.5  # the tooth's middle above the ground


class BigTooth:
    def __init__(self):
        k = c.Clay((-2.7, -2.4, -3.9), (2.7, 2.4, 2.9), 0.05)
        k.add(k.blob((0, 0, 0.25), (2.12, 1.82, 1.75)), 0.01)
        k.add(k.blob((0, 0, -1.1), (1.72, 1.45, 1.1)), 0.7)
        for p in ((-1.0, -0.8, 1.35), (1.02, -0.78, 1.28), (-0.98, 0.8, 1.42), (0.98, 0.8, 1.36)):
            k.add(k.blob(p, (0.98, 0.88, 0.98)), 0.2)
        for s in (-1, 1):
            k.add(k.limb((s * 0.82, 0, -1.3), (s * 1.0, 0.03, -2.3), 0.9, 0.7), 0.4)
            k.add(k.limb((s * 1.0, 0.03, -2.3), (s * 1.0, 0.0, -3.0), 0.7, 0.52), 0.4)
        v, f = k.surface()
        whole = BVHTree.FromPolygons(v.tolist(), f.tolist())

        def on_face(x, z, lift=0.02):
            p = whole.ray_cast(Vector((x, -5, z)), Vector((0, 1, 0)))[0]
            return p + Vector((0, -lift, 0))

        self.hole = on_face(*CAVITY, 0)
        self.top = LIFT + min(whole.ray_cast(Vector((x, -0.12, 5)), Vector((0, 0, -1)))[0].z for x in (-0.15, 0.35))
        k.cut(k.blob(self.hole, (0.36, 0.3, 0.33)), 0.06)
        k.cut(k.blob(self.hole + Vector((0.24, 0, -0.16)), (0.22, 0.22, 0.2)), 0.06)

        self.root = c.empty()
        self.squash = c.empty(parent=self.root)
        inner = c.empty((0, 0, LIFT), self.squash)
        body = k.build(c.ENAMEL, inner)
        v, _ = k.surface()
        crown, ivory, decay = (np.array(c.linear(h)) for h in ("#ffffff", "#f3dfbd", "#3b1d10"))
        root = np.clip((-1.5 - v[:, 2]) / 1.0 + 0.5, 0, 1)[:, None]
        colour = crown * (1 - root) + ivory * root
        near = np.minimum(np.linalg.norm((v - self.hole) / (0.4, 0.36, 0.37), axis=1),
                          np.linalg.norm((v - self.hole - (0.24, 0, -0.16)) / (0.26, 0.28, 0.24), axis=1))
        rot = np.clip((1.08 - near) / 0.22, 0, 1)[:, None]
        c.paint(body, colour * (1 - rot) + decay * rot)

        # the white filling: the tooth's own whole surface, showing only where the hole was
        whole_clay = c.Clay((self.hole.x - 0.75, self.hole.y - 0.35, self.hole.z - 0.65), (self.hole.x + 0.85, self.hole.y + 0.75, self.hole.z + 0.65), 0.05)
        g = whole_clay
        g.add(g.blob((0, 0, 0.25), (2.12, 1.82, 1.75)), 0.01)
        g.add(g.blob((-1.0, -0.8, 1.35), (0.98, 0.88, 0.98)), 0.2)
        cap = g.blob(self.hole + Vector((0.06, 0, -0.04)), (0.6, 0.54, 0.54))
        g.d = np.maximum(g.d - np.clip(-cap * 0.1 - 0.006, -0.05, 0.03), cap)  # feathered, so no edge shows
        self.filling = c.empty(self.hole + Vector((0, 0.3, 0)), inner)
        patch = g.build(c.ENAMEL, self.filling)
        c.paint(patch, np.tile(crown, (len(patch.data.vertices), 1)))
        patch.location = -(self.hole + Vector((0, 0.3, 0)))

        self.eyes, self.smiles = [], []
        for s in (-1, 1):
            e = c.empty(on_face(s * 0.72, -0.12), inner)
            c.ball((0, 0, 0), (0.25, 0.13, 0.34), c.BLACK, e)
            c.ball((-0.07, -0.12, 0.13), (0.075, 0.04, 0.09), c.EYE, e)
            self.eyes.append(e)
            arc = [on_face(s * 0.72 + 0.32 * math.cos(a), -0.24 + 0.3 * math.sin(a)) for a in np.linspace(0.1, math.pi - 0.1, 7)]
            self.smiles.append(c.tube(arc, 0.075, c.SOFT_BLACK, inner, [0.45, 1, 1, 1, 1, 1, 0.45]))
            c.ball(on_face(s * 1.22, -0.62, -0.06), (0.24, 0.1, 0.15), BLUSH, inner)
        self.worry = c.tube([on_face(x, -0.84 - 1.7 * x * x) for x in np.linspace(-0.26, 0.26, 6)], 0.065, c.SOFT_BLACK, inner, [0.5, 1, 1, 1, 1, 0.5])
        self.grin = c.empty(on_face(0, -0.66, 0.0), inner)
        pts = [(math.cos(a) * 0.42, -0.04, math.sin(a) * (0.48 if a > math.pi else 0.04)) for a in np.linspace(0, 2 * math.pi, 40, endpoint=False)]
        c.mesh(pts, [tuple(range(40))[::-1]], c.MOUTH, self.grin)
        c.ball((0, -0.03, -0.32), (0.21, 0.05, 0.11), c.TONGUE, self.grin)


BLUSH = c.material("blush", "#f59ab8", 0.5)
SNOW = c.material("snow", "#eef4ff", 0.75, sss=0.2, bump=0.35, bump_scale=5)
SKY = c.material("sky", "#0e4a5c", 0.9)
FLAKE = c.material("flake", "#ffffff", 0.6, glow=0.5)
PASTE = c.material("paste", "#d9f4ff", 0.2, sss=0.2, coat=0.6)


def gift(size, loc, paper, ribbon, turn=0.0):
    g = c.empty(loc)
    g.rotation_euler.z = turn
    w, d, h = size
    c.box((w, d, h), 0.05, (0, 0, h / 2), paper, g)
    c.box((w + 0.03, 0.2, h + 0.03), 0.02, (0, 0, h / 2), ribbon, g)
    c.box((0.2, d + 0.03, h + 0.03), 0.02, (0, 0, h / 2), ribbon, g)
    return g


def ladder(foot, head, width):
    foot, head = Vector(foot), Vector(head)
    wood = c.wood("#7a4522", "#c98a4e", (3, 3, 0.4))
    side = Vector((0.25, -1, 0)).normalized() * width / 2
    for s in (-1, 1):
        c.tube([foot + side * s, head + side * s], 0.065, wood, smooth=False)
    n = 11
    for i in range(n):
        p = foot.lerp(head, (i + 0.6) / n)
        c.tube([p - side, p + side], 0.05, wood, smooth=False)


def toothpaste(parent):
    g = c.empty(parent=parent)
    verts, faces, n = [], [], 40
    for i, z in enumerate(np.linspace(0, 1, 14)):
        flat = 1 - 0.93 * z
        for a in np.linspace(0, 2 * math.pi, n, endpoint=False):
            verts.append(((0.55 + 0.16 * z) * math.cos(a), 0.5 * flat * math.sin(a), 0.35 + 2.4 * z))
        if i:
            faces += [((i - 1) * n + j, (i - 1) * n + (j + 1) % n, i * n + (j + 1) % n, i * n + j) for j in range(n)]
    c.mesh(verts, faces, c.PINK_PLASTIC, g)
    c.box((1.44, 0.13, 0.2), 0.03, (0, 0, 2.8), c.WHITE, g)
    c.ball((0, 0, 0.38), (0.55, 0.5, 0.16), c.WHITE, g)
    c.tube([(0, 0, 0.3), (0, 0, -0.12)], 0.27, c.WHITE, g, smooth=False)
    c.ball((0, 0, -0.2), (0.2, 0.2, 0.22), PASTE, g)
    c.box((0.95, 0.03, 0.5), 0.01, (0, -0.42, 1.35), c.WHITE, g).rotation_euler.x = -0.17
    return g


def trowel(parent):
    """A builder's trowel, loaded with white filling."""
    g = c.empty(parent=parent)
    c.tube([(0, 1.5, 0), (0, 0.75, 0)], 0.13, c.TEAL, g, smooth=False)
    c.tube([(0, 0.75, 0), (0, 0.5, -0.12), (0, 0.25, 0)], 0.055, STEEL, g)
    c.mesh([(-0.32, 0.3, 0), (0.32, 0.3, 0), (0.2, -0.45, 0), (-0.2, -0.45, 0), (-0.32, 0.3, 0.05), (0.32, 0.3, 0.05), (0.2, -0.45, 0.05), (-0.2, -0.45, 0.05)],
           [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], STEEL, g).data.polygons.foreach_set("use_smooth", [False] * 6)
    c.ball((0, -0.12, 0.1), (0.2, 0.27, 0.13), c.WHITE, g)
    return g


def water():
    """Dark icy water: strongly reflective, with small moving ripples."""
    m = c.material("water", "#063646", 0.035, coat=1)
    n, l = m.node_tree.nodes, m.node_tree.links
    b = n["Principled BSDF"]
    b.inputs["IOR"].default_value = 2.1
    tc, mp, waves, bump = (n.new(f"ShaderNode{k}") for k in ("TexCoord", "Mapping", "TexNoise", "Bump"))
    mp.inputs["Scale"].default_value = (0.9, 2.4, 1)
    waves.noise_dimensions = "4D"
    waves.inputs["Scale"].default_value, waves.inputs["Detail"].default_value = 1.6, 2
    bump.inputs["Strength"].default_value, bump.inputs["Distance"].default_value = 0.2, 0.08
    l.new(tc.outputs["Object"], mp.inputs["Vector"])
    l.new(mp.outputs["Vector"], waves.inputs["Vector"])
    l.new(waves.outputs["Fac"], bump.inputs["Height"])
    for socket in ("Normal", "Coat Normal"):
        l.new(bump.outputs["Normal"], b.inputs[socket])
    return m, waves


def instances(source, count):
    """Copies that share one mesh, so hundreds of flakes cost almost no memory."""
    copies = [source]
    for _ in range(count - 1):
        o = source.copy()
        c.scene.collection.objects.link(o)
        copies.append(o)
    return copies


STEEL = c.material("steel", "#c9ccd2", 0.22, 1)


class Film:
    def __init__(self):
        rnd = random.Random(4)
        self.tooth = BigTooth()
        first = c.Santa()
        first.root.scale = (SIZE,) * 3
        self.builder, self.scrubber, self.top, self.helper = first, first.clone(), first.clone(), first.clone()

        self.stand_top = self.tooth.top + 2.0 * SIZE

        def stand(s, loc, turn):
            s.root.location, s.root.rotation_euler = loc, (0, 0, math.radians(turn))

        hole = self.tooth.hole + Vector((0, 0, LIFT))
        stand(self.builder, (hole.x - 1.3, hole.y + 0.1, hole.z - 0.94), 80)
        stand(self.scrubber, (3.22, -0.4, 2.56), -78)
        stand(self.top, (0.1, -0.12, self.stand_top), 6)
        stand(self.helper, (-1.15, -2.9, 0.56), 4)
        feet = self.builder.root.location
        self.builder_z = feet.z
        ladder((feet.x - 0.35, feet.y - 0.05, 0), (feet.x + 0.22, feet.y + 0.02, feet.z + 0.55), 0.78)
        self.big_brush = c.brush(self.scrubber.root, 1.15)
        self.mop = c.brush(self.top.root, 1.05)
        self.tool = trowel(self.builder.root)
        self.paste = toothpaste(self.helper.root)
        self.paste.scale = (0.72,) * 3

        gift((1.7, 1.5, 1.0), (3.3, -0.35, 0), c.GREEN, c.GOLD, 0.15)
        gift((1.35, 1.25, 0.88), (3.27, -0.38, 1.0), c.WHITE, c.PINK, -0.12)
        gift((0.85, 0.8, 0.7), (-3.0, -2.6, 0), c.PINK, c.GOLD, 0.4)
        gift((0.6, 0.6, 0.5), (2.3, -3.0, 0), c.RED, c.WHITE, -0.3)

        # foam where the brushes work
        self.foam = []
        for parent, centre, spread, count in ((self.scrubber.root, (0, -3.1, 2.9), (0.6, 0.18, 1.2), 34), (self.top.root, (-0.7, -2.0, -1.62), (1.0, 0.4, 0.14), 34)):
            for _ in range(count):
                at = [o + s * rnd.uniform(-1, 1) for o, s in zip(centre, spread)]
                r = rnd.uniform(0.1, 0.26)
                self.foam.append((c.ball(at, r, c.FOAM, parent), r, rnd.random()))

        # snowy ground, evening sky, blurred trees and lights
        nx, ny = 260, 200
        xs, ys = np.linspace(-16, 16, nx), np.linspace(-9, 14, ny)

        def height(x, y):
            z = 0.1 * math.sin(x * 0.9 + 1) * math.cos(y * 0.8) - 0.06 + 0.02 * max(0, y - 3) ** 1.5
            u, v = (x - POND[0]) / POND[2], (y - POND[1]) / POND[3]
            a = math.atan2(v, u)
            edge = math.hypot(u, v) / (1 + 0.1 * math.sin(3 * a + 1) + 0.06 * math.sin(5 * a))
            bank = 0.09 * math.exp(-(((edge - 1.16) / 0.13) ** 2))
            return z * c.ease(edge, 0.9, 1.6) + bank - 0.5 * (1 - c.ease(edge, 0.72, 1.12))

        ground = [(x, y, height(x, y)) for y in ys for x in xs]
        c.mesh(ground, [(j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i) for j in range(ny - 1) for i in range(nx - 1)], SNOW)
        wet, self.waves = water()
        x, y, a, b = POND
        c.mesh([(x - 1.3 * a, y - 1.3 * b, WATER_LEVEL), (x + 1.3 * a, y - 1.3 * b, WATER_LEVEL), (x + 1.3 * a, y + 1.3 * b, WATER_LEVEL), (x - 1.3 * a, y + 1.3 * b, WATER_LEVEL)], [(0, 1, 2, 3)], wet)
        sky = c.mesh([(-30, 14, -5), (30, 14, -5), (30, 14, 30), (-30, 14, 30)], [(0, 1, 2, 3)], SKY)
        self.bulbs = [c.material(f"bulb{i}", h, glow=g) for i, (h, g) in enumerate((("#ffb52e", 16), ("#ff3b6b", 14), ("#39c3ff", 14), ("#fff1cf", 16)))]
        self.lamps = []

        def bulb(at, size, kind):
            c.ball(at, size, self.bulbs[kind])
            self.lamps.append((Vector(at), kind))

        for x, y, size in ((-6.0, 9, 1.5), (5.8, 9.5, 1.7), (-2.6, 12, 1.2), (2.4, 12.4, 1.1)):
            for z, r in ((0.8, 1.55), (1.9, 1.25), (2.9, 0.9), (3.8, 0.5)):
                bpy.ops.mesh.primitive_cone_add(vertices=48, radius1=r * size, radius2=r * size * 0.2, depth=1.6 * size, location=(x, y, z * size))
                c.finish(bpy.context.object, c.PINE)
                for _ in range(int(9 * r)):
                    a, h = rnd.uniform(math.pi, 2 * math.pi), rnd.random()
                    q = r * size * (1 - 0.8 * h) + 0.06
                    bulb((x + q * math.cos(a), y + q * math.sin(a), (z - 0.8 + 1.6 * h) * size), 0.075, rnd.randrange(4))
        for i in range(30):
            x = -8 + i * 0.55
            bulb((x, 8, 9.9 - 0.9 * abs(math.sin(x * 0.5 + 0.8))), 0.1, i % 4)
        c.tube([(x, 8.05, 10.02 - 0.9 * abs(math.sin(x * 0.5 + 0.8))) for x in np.linspace(-8.5, 8.5, 90)], 0.025, c.PINE, smooth=False)

        # falling snow at every depth, and paper confetti for the moment the tooth is fixed
        self.snow = [(o, rnd.uniform(-7, 7), rnd.uniform(-7.5, 7), rnd.random(), rnd.uniform(0.55, 1.1), rnd.uniform(0, 6)) for o in instances(c.ball((0, 0, 0), 1, FLAKE), 230)]
        for o, *_, size in self.snow:
            o.scale = (0.022 + 0.005 * size,) * 3
        self.confetti = []
        for paper in (c.PINK_PLASTIC, c.GOLD, c.WHITE, c.TEAL):
            for o in instances(c.box((0.15, 0.1, 0.012), 0.004, (0, 0, 0), paper), 26):
                side = rnd.choice((-1, 1))
                speed = (side * rnd.uniform(-0.5, 5.5), rnd.uniform(-5, 1.5), rnd.uniform(5, 13))
                self.confetti.append((o, Vector((side * 1.6, 0.6, 5.0)), speed, rnd.uniform(0.9, 1.6), rnd.uniform(0, 6)))

        key = c.area((-6, -9, 11), (0, 0, 3.6), 5, 1900, "#ffe6c8")
        key.visible_glossy = True
        c.area((7, -8, 4), (0, 0, 3), 5, 560, "#ffc9a0")
        c.spare(c.area((-6, 6, 9), (0, 0, 4), 3, 1100, "#8fc4ff"), sky)
        c.spare(c.area((6, 6, 8), (0, 0, 4), 3, 900, "#9fd0ff"), sky)
        c.area((0, 7, 1.5), (0, 14, 6), 6, 500, "#2fa3b8")
        world = c.scene.world = bpy.data.worlds.new("world")
        world.use_nodes = True
        bg = world.node_tree.nodes["Background"]
        bg.inputs[0].default_value, bg.inputs[1].default_value = c.linear("#5b7fa3"), 0.4
        cam = bpy.data.cameras.new("cam")
        cam.sensor_fit, cam.sensor_height, cam.lens = "VERTICAL", 36, 50
        cam.dof.use_dof, cam.dof.aperture_fstop = True, 0.45
        self.cam = bpy.data.objects.new("cam", cam)
        c.scene.collection.objects.link(self.cam)
        c.scene.camera = self.cam

    def pose(self, t):
        joy = c.spring(t, FIXED, 11, 4)
        party = t >= FIXED
        u = t - FIXED
        hop = abs(math.sin(u * 5.07)) * math.exp(-0.25 * u) if party else 0

        # the tooth worries, then beams
        tooth = self.tooth
        lift = 0.28 * hop
        squash = 0.09 * math.exp(-5 * u) * math.sin(15 * u) if party else 0.008 * math.sin(t * 6)
        tooth.root.location.z = lift
        tooth.squash.scale = (1 + squash * 0.6, 1 + squash * 0.6, 1 - squash)
        for e, m in zip(tooth.eyes, tooth.smiles):
            for o in e.children:
                o.hide_render = party
            m.hide_render = not party
            e.scale.z = 1 - 0.9 * math.exp(-(((t % 2.3 - 1.2) / 0.05) ** 2))
        tooth.worry.hide_render = party
        for o in tooth.grin.children:
            o.hide_render = not party
        tooth.grin.scale = (1, 1, max(0.05, joy))
        filled = c.ease(t, 1.4, 5.6)
        steps = (math.floor(filled * 5) + c.ease(filled * 5 % 1, 0, 0.5)) / 5  # one trowel stroke at a time
        tooth.filling.scale = (max(0.01, steps),) * 3

        # `go` carries each Santa from working (0) to cheering (1)
        go = c.ease(t, FIXED, FIXED + 0.3)
        bounce = [abs(math.sin(math.pi * t / 0.5167 + k)) * (0.05 + 0.09 * go) for k in (0, 0.9, 1.8)]
        self.builder.root.location.z = self.builder_z + bounce[0]
        self.scrubber.root.location.z = 2.56 + bounce[1]
        wave = math.sin(max(0, u) * 10)

        def mix(a, b):
            return Vector(a).lerp(Vector(b), go)

        def act(santa, left, right, prop, work_face, party_face):
            """Each hand is (wrist, aim) and the prop (place, turn); every one is given for work, then for the party."""
            santa.reach(0, *(mix(a, b) for a, b in zip(*left)))
            santa.reach(1, *(mix(a, b) for a, b in zip(*right)))
            thing, work, party_ = prop
            thing.location, thing.rotation_euler = mix(work[0], party_[0]), mix(work[1], party_[1])
            keys = {*work_face, *party_face} - {"blink"}
            neutral = {"mouth": 0.9}
            face = {k: (1 - go) * work_face.get(k, neutral.get(k, 0)) + go * party_face.get(k, neutral.get(k, 0)) for k in keys}
            santa.express(t, blink=work_face.get("blink", 0), **face)

        # on the ladder: pats the filling into the hole
        beat = t * 2 * math.pi / 1.24
        dab = 0.5 + 0.5 * math.sin(beat)
        tip = Vector((0.12 * math.cos(beat * 0.5), -2.7 - 0.45 * dab, 2.75 + 0.22 * math.sin(beat * 0.5)))
        grip = tip + Vector((0, 1.25, 0))
        self.builder.root.rotation_euler.z = math.radians(80 - 58 * go)
        act(self.builder,
            ((grip + Vector((-0.12, 0.42, -0.35)), grip + Vector((0, -0.1, 0.05))), ((-1.85, -0.9, 2.9), (-2.0 + 0.3 * wave, -1.0, 4.2))),
            (((0.9, -1.75, 1.7), (0.4, -2.4, 1.9)), ((0.95, -1.6, 1.4), (0.2, -1.7, 1.5))),
            (self.tool, (tip, (0.12, 0, 0)), ((-2.0 + 0.2 * wave, -1.0, 4.95), (math.radians(-82), 0, 0))),
            {"down": 0.1, "mouth": 0.8 + 0.12 * dab, "nod": 0.04 * math.sin(beat), "tilt": 0.05 * math.sin(beat * 0.5), "turn": -0.45, "blink": 0.3},
            {"mouth": 1.05, "tilt": 0.08 * wave, "turn": -0.1, "laugh": 1})

        # on the presents: scrubs the side with a big toothbrush
        head = Vector((0, -2.72, 3.0 + 0.75 * math.sin(t * 2 * math.pi / 0.62)))
        self.scrubber.root.rotation_euler.z = math.radians(-78 + 60 * go)
        act(self.scrubber,
            ((head + Vector((-0.55, 0.62, -1.15)), head + Vector((-0.1, 0.1, -0.95))), ((-0.95, -1.6, 1.4), (-0.2, -1.7, 1.5))),
            ((head + Vector((0.55, 0.62, -2.0)), head + Vector((0.15, 0.1, -1.7))), ((1.8, -0.9, 2.7), (1.92, -1.1, 4.0))),
            (self.big_brush, (head, (0, math.radians(86), 0)), ((1.95, -1.2, 5.6 + 0.15 * wave), (0, math.radians(88), 0))),
            {"down": 0.05, "mouth": 0.9, "nod": 0.05 * math.sin(t * 10.1), "tilt": 0.05 * math.sin(t * 5), "turn": 0.45, "blink": 1.3},
            {"mouth": 1.05, "tilt": 0.08 * wave, "turn": 0.1, "laugh": 1})

        # on top: brushes the chewing surface
        s = self.top
        s.root.location.z = self.stand_top + lift - self.tooth.top * squash
        head = Vector((-1.2 + 0.4 * math.sin(t * 2 * math.pi / 0.62 + 1), -2.05, -1.42))
        d = Vector((math.cos(math.radians(50)), 0, math.sin(math.radians(50))))
        act(s,
            ((head + d * 1.75 + Vector((-0.6, 0.12, 0.22)), head + d * 1.75), ((-1.85, -0.7, 2.7), (-2.1 - 0.3 * wave, -0.8, 4.0))),
            ((head + d * 3.1 + Vector((0.6, 0.12, 0.1)), head + d * 3.1), ((1.85, -0.7, 2.7), (2.05, -0.8, 4.0))),
            (self.mop, (head, (math.pi / 2, math.radians(-50), 0)), ((2.1 + 0.1 * wave, -0.9, 5.7), (0, math.radians(88), 0))),
            {"look": 0.1 * math.sin(t * 5), "down": 0.2, "mouth": 0.95, "nod": 0.06, "tilt": 0.07 * math.sin(t * 5), "blink": 2.1},
            {"mouth": 1.05, "tilt": 0.1 * math.sin(max(0, u) * 5), "laugh": 1})

        # in front: brings the toothpaste
        w = math.sin(t * 2 * math.pi / 1.24)
        self.helper.root.location.z = 0.56 + 0.03 * abs(w) * (1 - go) + 0.16 * hop
        z = 0.12 + 0.08 * w + 0.1 * go
        hands = [((side * 1.15, -1.9, 1.0 + z), (side * 0.3, -2.1, 1.2 + z)) for side in (-1, 1)]
        place = ((0, -2.1, z), (0, math.radians(8 * w), 0))
        act(self.helper, (hands[0], hands[0]), (hands[1], hands[1]), (self.paste, place, place),
            {"look": 0.25 * math.sin(t * 1.7), "mouth": 0.95, "tilt": 0.08 * w, "blink": 0.9}, {"mouth": 1.05, "tilt": 0.08 * w, "laugh": 1})

        for f, r, phase in self.foam:
            grow = c.ease(t, phase * 2.5, phase * 2.5 + 0.5) * (1 - c.ease(t, FIXED - 0.15, FIXED + 0.1))
            f.hide_render = grow < 0.03
            f.scale = (r * max(0.01, grow) * (1 + 0.12 * math.sin(t * 8 + phase * 20)),) * 3
        self.waves.inputs["W"].default_value = t * 0.55
        for o, x, y, start, speed, phase in self.snow:
            o.location = (x + 0.25 * math.sin(t * 1.3 + phase), y, (start * 13 - t * speed) % 13 - 0.3)
        for o, origin, speed, fall, phase in self.confetti:
            slow = (1 - math.exp(-2.2 * max(0, u))) / 2.2
            o.location = origin + Vector(speed) * slow - Vector((0.2 * math.sin(4 * u + phase), 0, fall * max(0, u)))
            o.rotation_euler = (phase + 7 * u, phase * 2 + 5 * u, phase)
            o.hide_render = not party or o.location.z < 0.05
        for i, m in enumerate(self.bulbs):
            m.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 15 + 7 * math.sin(t * 3 + i * 1.7)

        k = c.ease(t, 0, 12)
        loc, look = Vector((1.4 - 1.8 * k, -21 + 1.2 * k, 5.0)), Vector((0.2, 0, 5.25))
        self.cam.location = loc
        self.cam.rotation_euler = (look - loc).to_track_quat("-Z", "Y").to_euler()
        self.cam.data.dof.focus_distance = abs(loc.y) - 1.9

    def glints(self):
        """Where the sparkles go on screen: the repaired spot, the crown and the lower front."""
        spots = []
        for p in ((*CAVITY[:1], self.tooth.hole.y, CAVITY[1]), (1.35, -1.3, 1.1), (0.1, -1.8, 0.75)):
            q = Vector((p[0], p[1], p[2] + LIFT + self.tooth.root.location.z))
            v = world_to_camera_view(c.scene, self.cam, q)
            spots.append([v.x, 1 - v.y])
        return spots

    def glows(self):
        """Lamps that can be seen from the camera: screen place and colour number."""
        bpy.context.view_layer.update()
        graph, eye, out = bpy.context.evaluated_depsgraph_get(), self.cam.location, []
        for at, kind in self.lamps:
            way = at - eye
            v = world_to_camera_view(c.scene, self.cam, at)
            if 0 < v.x < 1 and 0 < v.y < 1 and not c.scene.ray_cast(graph, eye, way.normalized(), distance=way.length - 0.3)[0]:
                out.append([round(v.x, 4), round(1 - v.y, 4), kind])
        return out


if __name__ == "__main__":
    out, first, last = Path(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3])
    step, samples, scale = (int(a) for a in (sys.argv[4:] + ["1", "24", "75"][len(sys.argv) - 4 :]))
    out.mkdir(parents=True, exist_ok=True)
    c.setup(samples, scale)
    film = Film()
    for frame in range(first, last + 1, step):
        path = out / f"{frame:04d}.jpg"
        if path.exists():
            continue
        film.pose(frame / FPS)
        c.scene.render.filepath = str(path)
        bpy.ops.render.render(write_still=True)
        (out / f"{frame:04d}.json").write_text(json.dumps({"glints": film.glints(), "glows": film.glows()}))
