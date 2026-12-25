"""Renders the website's 3D dental pictures, on a transparent background.

Needs Python 3.13 with: pip install bpy scikit-image
Usage: python art.py <out dir> <samples> <scale %> <picture>
Pictures: tooth, care, implant, smile, row. Copy the PNGs to frontend/public/images/original as
art-<picture>.png and run `pnpm --filter @edc/frontend images`.
"""

import math
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "christmas-reel"))
import characters as c  # noqa: E402

ENAMEL = c.material("clean enamel", "#fbfaf6", 0.16, coat=1, sss=0.12)
ROOTED = c.material("rooted enamel", rough=0.16, coat=1, sss=0.12, tone=True)
GUM = c.material("gum", "#e2368f", 0.24, coat=0.9, sss=0.25, bump=0.1, bump_scale=5)
TITANIUM = c.material("titanium", "#b9c3cc", 0.24, 1)
CHROME = c.material("chrome", "#dfe6ea", 0.1, 1)
GLASS = c.material("mirror", "#cfeaf3", 0.03, 1)

# width, height and kind of the seven teeth from the middle of the mouth to the back
ARCH = [(0.86, 1.12, "front"), (0.84, 1.1, "front"), (0.86, 1.18, "canine"), (0.88, 1.02, "small"),
        (0.9, 0.98, "small"), (1.2, 0.92, "molar"), (1.16, 0.88, "molar")]
UPPER = [(1.08, 1.3, "front"), (0.9, 1.18, "front"), (0.92, 1.26, "canine"), (0.86, 1.06, "small"),
         (0.86, 1.02, "small"), (1.14, 0.94, "molar"), (1.1, 0.9, "molar")]


def crown(w, h, kind):
    """One tooth standing on z = 0 and reaching up to z = h, as points and faces."""
    k = c.Clay((-w * 0.75, -0.8, -0.55), (w * 0.75, 0.8, h + 0.3), 0.035)
    x, y, z = k.x / (w / 2), k.y, k.z
    if kind == "front":
        top = h - 0.05 * x**2 + 0.012 * np.cos(x * 9)
    elif kind == "canine":
        top = h - 0.17 * np.abs(x) ** 1.4
    elif kind == "small":
        top = h - 0.12 * np.abs(x) ** 1.6
    else:
        top = h - 0.07 * (1 + np.cos(x * 2 * math.pi * 0.95)) - 0.06 * x**2
    up = np.clip(z / h, -0.4, 1.05)
    wide = 1.03 - 0.17 * (1 - up) ** 2
    thin = {"front": 0.42, "canine": 0.46, "small": 0.5, "molar": 0.56}[kind]
    thick = thin * (1 - (0.42 if kind == "front" else 0.16) * np.clip(up, 0, 1) ** 2)
    q = (np.abs(x / wide) ** 3.4 + np.abs(y / thick) ** 2.5) ** (1 / 2.8)
    side, lid = (q - 1) * 0.4, z - top
    k.d = -c.smin(-side, -lid, 0.16)
    k.cut(k.z + 0.45, 0.02)
    return k.surface()


def layout(teeth):
    """Tooth centres along the row, with the middle of the mouth at 0."""
    out, x = [], 0.0
    for w, h, kind in teeth:
        out += [(x + w / 2, w, h, kind), (-x - w / 2, w, h, kind)]
        x += w
    return sorted(out), x


def gum(places, low, high):
    """The gum: low in front of each tooth, rising to a point between neighbours."""
    k = c.Clay((low, -0.95, -1.9), (high, 0.95, 0.6), 0.05)
    line = np.full(k.x.shape, 0.3)
    for x, w, _, _ in places:
        t = np.abs((k.x - x) / (w / 2))
        line = np.where(t <= 1, -0.02 + 0.34 * t**2.6, line)
    swell = 0.62 + 0.07 * np.cos(np.clip((k.z + 0.3) * 1.6, -3, 3))
    for x, w, _, _ in places:
        swell += 0.05 * np.exp(-(((k.x - x) / (w * 0.32)) ** 2)) * np.exp(-((k.z + 0.7) ** 2) * 1.4)
    k.d = -c.smin(-(np.abs(k.y) - swell), -(k.z - line) * 0.8, 0.2)
    return k


def bend(v, radius):
    """Wraps a straight row round the front of a mouth."""
    a, r = v[:, 0] / radius, radius - v[:, 1]
    return np.stack([r * np.sin(a) * 0.92, -r * np.cos(a) * 1.12, v[:, 2]], 1)


def jaw(teeth, radius, parent):
    places, half = layout(teeth)
    k = gum(places, -half - 0.12, half + 0.12)
    k.cut(half + 0.02 - np.abs(k.x), 0.3)
    k.cut(k.z + 1.25, 0.3)
    v, f = k.surface()
    parts = [(v, f, GUM)] + [(cv + (x, 0, 0), cf, ENAMEL) for x, w, h, kind in places for cv, cf in [crown(w * 0.985, h, kind)]]
    for v, f, m in parts:
        o = c.mesh(bend(v, radius).tolist(), f.tolist(), m, parent)
        o.modifiers.new("smooth", "SMOOTH").iterations = 4


def molar(parent, roots=True):
    k = c.Clay((-2.7, -2.4, -3.9), (2.7, 2.4, 2.9), 0.05)
    k.add(k.blob((0, 0, 0.25), (2.12, 1.82, 1.75)), 0.01)
    k.add(k.blob((0, 0, -1.1), (1.72, 1.45, 1.1)), 0.7)
    for p in ((-1.0, -0.8, 1.35), (1.02, -0.78, 1.28), (-0.98, 0.8, 1.42), (0.98, 0.8, 1.36)):
        k.add(k.blob(p, (0.98, 0.88, 0.9)), 0.42)
    if roots:
        for s in (-1, 1):
            k.add(k.limb((s * 0.82, 0, -1.3), (s * 1.0, 0.03, -2.3), 0.9, 0.7), 0.4)
            k.add(k.limb((s * 1.0, 0.03, -2.3), (s * 1.0, 0.0, -3.0), 0.7, 0.52), 0.4)
    else:
        k.cut(k.z + 1.6, 0.25)
    o = k.build(ROOTED, parent)
    v, _ = k.surface()
    white, ivory = np.array(c.linear("#fdfcf9")), np.array(c.linear("#f6e6cd"))
    t = np.clip((-1.3 - v[:, 2]) / 1.2, 0, 1)[:, None] * (1 if roots else 0)
    c.paint(o, white * (1 - t) + ivory * t)


def mirror(parent):
    """A dentist's mouth mirror, with its handle along -z."""
    disc = c.empty((0, 0, 0), parent)
    disc.rotation_euler = (math.radians(90), 0, 0)
    c.ring((0, 0, 0), (1, 1), 0.1, CHROME, disc)
    c.ball((0, 0, 0), (0.98, 0.98, 0.05), GLASS, disc)
    c.tube([(0, 0, -1.02), (0, 0.05, -1.6), (0, 0.1, -2.4)], 0.09, CHROME, parent)
    c.tube([(0, 0.1, -2.3), (0, 0.1, -2.6), (0, 0.1, -5.2), (0, 0.1, -5.5)], 0.19, c.PINK_PLASTIC, parent, [0.5, 1, 1, 0.7])


def implant(parent):
    top = c.empty((0, 0, 2.3), parent)
    top.scale = (0.82,) * 3
    molar(top, roots=False)
    c.tube([(0, 0, 1.25), (0, 0, 0.35)], 0.72, CHROME, parent, [1.2, 0.95], smooth=False)
    c.tube([(0, 0, 0.35), (0, 0, 0.05)], 0.92, TITANIUM, parent, smooth=False)
    c.tube([(0, 0, 0.1), (0, 0, -3.3), (0, 0, -3.9)], 0.74, TITANIUM, parent, [1, 0.78, 0.45], smooth=False)
    turns, pts, radii = 9, [], []
    for i in range(turns * 28 + 1):
        t = i / (turns * 28)
        a, r = t * turns * 2 * math.pi, 0.8 - 0.2 * t - 0.2 * max(0, t - 0.88) / 0.12
        pts.append((r * math.cos(a), r * math.sin(a), -0.15 - 3.55 * t))
        radii.append(min(1, 12 * t, 12 * (1 - t)) or 0.05)
    c.tube(pts, 0.125, TITANIUM, parent, radii, smooth=False)


def studio(target, reach):
    c.area((-5 * reach, -8 * reach, 9 * reach), target, 7 * reach, 1150 * reach**2, "#ffffff")
    c.area((8 * reach, -6 * reach, 2 * reach), target, 5 * reach, 300 * reach**2, "#e4f8ff")
    c.area((-7 * reach, 5 * reach, 1 * reach), target, 5 * reach, 700 * reach**2, "#ff8cc4")
    c.area((7 * reach, 6 * reach, 5 * reach), target, 5 * reach, 700 * reach**2, "#7fdcf5")


def camera(loc, target, lens=70, ortho=None):
    d = bpy.data.cameras.new("camera")
    d.lens = lens
    if ortho:
        d.type, d.ortho_scale = "ORTHO", ortho
    o = bpy.data.objects.new("camera", d)
    c.scene.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    c.scene.camera = o


def world(colour, strength):
    w = c.scene.world = bpy.data.worlds.new("world")
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = c.linear(colour)
    w.node_tree.nodes["Background"].inputs[1].default_value = strength


def build(name):
    size = (1200, 1200)
    world("#eaf6fb", 0.55)
    g = c.empty()
    if name == "tooth":
        g.rotation_euler = (0.1, math.radians(-10), math.radians(24))
        molar(g)
        studio((0, 0, 0), 1)
        camera((0, -19, 3.2), (0, 0, -0.45), 98)
    elif name == "care":
        g.location, g.rotation_euler = (0.5, 0, 0), (0.1, math.radians(-7), math.radians(20))
        molar(g)
        m = c.empty((-1.95, -2.4, 0.75))
        m.rotation_euler = (math.radians(-8), math.radians(20), math.radians(14))
        m.scale = (0.98,) * 3
        mirror(m)
        b = c.empty((2.75, -2.4, 2.15))
        b.rotation_euler = (math.radians(6), math.radians(118), math.radians(-62))
        c.brush(b, 1.75)
        studio((0, 0, 0), 1)
        camera((0, -23, 3.0), (-0.3, 0, -0.95), 84)
    elif name == "implant":
        g.rotation_euler = (0.06, math.radians(14), math.radians(20))
        implant(g)
        studio((0, 0, 0), 1)
        camera((0, -24, 3.4), (0.1, 0, -0.05), 96)
    elif name == "smile":
        up, down = c.empty((0, 0, 1.45), g), c.empty((0, 0.25, -1.2), g)
        up.rotation_euler, down.rotation_euler = (math.radians(172), 0, 0), (math.radians(4), 0, 0)
        up.scale = (1, -1, 1)
        jaw(UPPER[:6], 3.3, up)
        jaw(ARCH[:6], 3.15, down)
        g.rotation_euler = (0, 0, math.radians(-22))
        studio((0, -1, 0), 1.1)
        camera((0, -24, 3.6), (0, -1.0, 0.1), 92)
    else:  # row: one jaw laid out flat, made to repeat from side to side
        places, half = layout(ARCH)
        period = half * 2
        wide = [(x + s * period, w, h, kind) for s in (-1, 0, 1) for x, w, h, kind in places]
        wide = [p for p in wide if abs(p[0]) < half + 2.6]
        gum(wide, -half - 1.5, half + 1.5).build(GUM, g)
        for x, w, h, kind in wide:
            v, f = crown(w * 0.985, h, kind)
            o = c.mesh((v + (x, 0, 0)).tolist(), f.tolist(), ENAMEL, g)
            o.modifiers.new("smooth", "SMOOTH").iterations = 4
        # even light from far away, so both ends of the picture match
        for angle, power, colour, spread in (((48, 0, -28), 2.6, "#ffffff", 40), ((70, 0, 50), 0.9, "#c9f2ff", 60), ((-35, 0, 0), 0.8, "#ffd0e6", 60)):
            d = bpy.data.lights.new("sun", "SUN")
            d.energy, d.color, d.angle = power, c.linear(colour)[:3], math.radians(spread)
            o = bpy.data.objects.new("sun", d)
            c.scene.collection.objects.link(o)
            o.rotation_euler = tuple(math.radians(a) for a in angle)
        size = (2400, 480)
        camera((0, -20, 0.38 + 20 * math.tan(math.radians(6))), (0, 0, 0.38), ortho=period)
    return size


out, samples, scale, name = Path(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
out.mkdir(parents=True, exist_ok=True)
size = build(name)
c.setup(samples, scale)
r = c.scene.render
r.resolution_x, r.resolution_y = size
r.film_transparent = True
r.image_settings.file_format, r.image_settings.color_mode = "PNG", "RGBA"
r.image_settings.compression = 60
c.scene.view_settings.view_transform = "Khronos PBR Neutral"
c.scene.view_settings.look = "None"
c.scene.view_settings.exposure = 0
r.filepath = str(out / f"{name}.png")
bpy.ops.render.render(write_still=True)
