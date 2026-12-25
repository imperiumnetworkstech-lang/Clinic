"""Adds the glow, colour grade, words, sparkle and logo to the rendered frames and makes the finished reel.

Usage: python titles.py <frames dir> <sound.wav> <out.mp4> [single frame to preview as a picture]
"""

import json
import math
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

HERE = Path(__file__).parent
FRAMES, SOUND, OUT = Path(sys.argv[1]), sys.argv[2], sys.argv[3]
W, H, FPS, LAST = 1080, 1920, 24, 288
GOLD, WHITE = (255, 214, 110), (255, 255, 255)
FONT = str(HERE / "caprasimo.ttf")
LOGO = Image.open(HERE.parent / "carousels/assets/logo.png").convert("RGBA")


def text_layer(lines, size, colours):
    font = ImageFont.truetype(FONT, size)
    height = int(size * 1.16)
    layer = Image.new("RGBA", (W, height * len(lines) + 60))
    d = ImageDraw.Draw(layer)
    for i, (line, colour) in enumerate(zip(lines, colours)):
        d.text((W / 2, 30 + height * (i + 0.5)), line, font=font, fill=colour, anchor="mm")
    shade = Image.new("RGBA", layer.size, (4, 20, 22, 0))
    shade.putalpha(layer.getchannel("A").filter(ImageFilter.GaussianBlur(9)).point(lambda a: min(255, int(a * 0.9))))
    return Image.alpha_composite(shade, layer)


def logo_pill():
    logo = LOGO.resize((int(LOGO.width * 82 / LOGO.height), 82), Image.LANCZOS)
    pill = Image.new("RGBA", (logo.width + 76, 122))
    ImageDraw.Draw(pill).rounded_rectangle((0, 0, pill.width - 1, 121), 34, fill=WHITE)
    pill.alpha_composite(logo, (38, 20))
    return pill


# start, end, picture, centre x, centre y
CARDS = [
    (0.0, 6.1, text_layer(["Santa’s team is", "fixing smiles!"], 104, [WHITE, GOLD]), 540, 290),
    (6.45, 99, text_layer(["Merry Christmas!"], 102, [WHITE]), 540, 240),
    (7.0, 99, logo_pill(), 540, 378),
]


def pop(t):
    return 1 - math.exp(-9 * t) * math.cos(13 * t)


def star(size, turn):
    s = Image.new("L", (size * 2, size * 2))
    d = ImageDraw.Draw(s)
    pts = []
    for i in range(8):
        a, r = turn + i * math.pi / 4, size * (0.96 if i % 2 == 0 else 0.13)
        pts.append((size + r * math.cos(a), size + r * math.sin(a)))
    d.polygon(pts, fill=255)
    return s


def sparkle(img, x, y, t, size):
    if not 0 < t < 0.9:
        return
    k = math.sin(math.pi * min(1, t / 0.9)) ** 0.7
    shape = star(max(4, int(size * k)), t * 1.1)
    glow = shape.filter(ImageFilter.GaussianBlur(max(2, size * 0.1)))
    at = (int(x - shape.width / 2), int(y - shape.height / 2))
    img.paste(Image.new("RGB", shape.size, (255, 236, 190)), at, glow)
    img.paste(Image.new("RGB", shape.size, WHITE), at, shape.filter(ImageFilter.GaussianBlur(0.8)))


def lamp(size, colour):
    """A soft round halo for one bulb."""
    y, x = np.mgrid[-1:1:size * 1j, -1:1:size * 1j]
    fall = np.clip(1 - np.hypot(x, y), 0, 1) ** 2.6
    return Image.fromarray((fall[..., None] * np.array(colour)).astype(np.uint8))


HALOS = [lamp(150, c) for c in ((190, 120, 40), (190, 45, 80), (45, 120, 190), (170, 145, 105))]
_y, _x = np.mgrid[-1:1:H * 1j, -1:1:W * 1j]
VIGNETTE = (1 - 0.2 * np.clip(np.hypot(_x * 0.75, _y) - 0.55, 0, 1) ** 1.5)[..., None].astype(np.float32)


def finish(img, lamps):
    """Bloom from the lamps and brightest spots, then the colour grade: teal shadows, warm lights."""
    light = Image.new("RGB", (W, H))
    for x, y, kind in lamps:
        halo = HALOS[kind]
        light.paste(ImageChops.lighter(light.crop(box := (int(x * W) - 75, int(y * H) - 75, int(x * W) + 75, int(y * H) + 75)), halo), box[:2])
    small = img.resize((W // 4, H // 4), Image.BILINEAR).point(lambda v: max(0, v - 215) * 2)
    light = ImageChops.add(light, small.filter(ImageFilter.GaussianBlur(9)).resize((W, H), Image.BILINEAR))
    a = np.asarray(ImageChops.screen(img, light), np.float32) / 255
    a = a + 0.10 * (a - 0.5) * (1 - np.abs(2 * a - 1))  # a gentle contrast curve
    luma = (a @ np.array([0.2126, 0.7152, 0.0722], np.float32))[..., None]
    a = luma + (a - luma) * 1.07
    a = a + (1 - luma) ** 2 * np.array([-0.012, 0.004, 0.016], np.float32) + luma**2 * np.array([0.02, 0.006, -0.022], np.float32)
    return Image.fromarray((np.clip(a * VIGNETTE, 0, 1) * 255 + 0.5).astype(np.uint8))


def compose(n):
    t = n / FPS
    img = Image.open(FRAMES / f"{n:04d}.jpg").convert("RGB")
    if img.size != (W, H):
        img = img.resize((W, H), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.4, 55, 2))
    places = json.loads((FRAMES / f"{n:04d}.json").read_text())
    img = finish(img, places["glows"])
    if t > 6.2:
        spots = places["glints"]
        for again in (6.25, 8.2):
            for (x, y), delay, size in zip(spots, (0, 0.35, 0.6), (190, 130, 100)):
                sparkle(img, x * W, y * H, t - again - delay, size)
    for start, end, card, x, y in CARDS:
        if not start <= t < end:
            continue
        k = pop(t - start) if start else 1
        fade = min(1, (t - start) / 0.1 if start else 1, (end - t) / 0.12)
        size = (max(1, int(card.width * k)), max(1, int(card.height * k)))
        c = card.resize(size, Image.BICUBIC) if size != card.size else card
        mask = c.getchannel("A")
        if fade < 1:
            mask = mask.point(lambda a: int(a * fade))
        img.paste(c.convert("RGB"), (int(x - c.width / 2), int(y - c.height / 2)), mask)
    return img


if len(sys.argv) > 4:
    compose(int(sys.argv[4])).save(OUT, quality=92)
else:
    ff = subprocess.Popen(
        ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
         "-i", SOUND, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", "48000", "-c:v", "libx264", "-preset", "slow",
         "-crf", "17", "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
         "-vf", "scale=out_color_matrix=bt709", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", OUT],
        stdin=subprocess.PIPE,
    )
    for n in range(LAST + 1):
        ff.stdin.write(compose(n).tobytes())
    ff.stdin.close()
    sys.exit(ff.wait())
