"""Adds the words, sparkle, snow and logo to the rendered frames and makes the finished reel.

Usage: python titles.py <frames dir> <sound.wav> <out.mp4> [single frame to preview as a picture]
"""

import json
import math
import random
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = Path(__file__).parent
FRAMES, SOUND, OUT = Path(sys.argv[1]), sys.argv[2], sys.argv[3]
W, H, FPS, LAST = 1080, 1920, 24, 249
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
    (6.45, 99, text_layer(["Merry Christmas!"], 112, [WHITE]), 540, 235),
    (7.0, 99, logo_pill(), 540, 370),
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


rnd = random.Random(2)
FLAKES = [(rnd.random(), rnd.random(), rnd.uniform(3, 9), rnd.uniform(0.1, 0.2), rnd.uniform(0, 6)) for _ in range(75)]


def compose(n):
    t = n / FPS
    img = Image.open(FRAMES / f"{n:04d}.jpg").convert("RGB")
    if img.size != (W, H):
        img = img.resize((W, H), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.4, 55, 2))
    if t > 6.2:  # snow drifts in with the greeting
        snow = Image.new("L", (W, H))
        d = ImageDraw.Draw(snow)
        strength = min(1, (t - 6.2) / 0.8)
        for x, y, r, speed, phase in FLAKES:
            cy = ((y + (t - 6.2) * speed) % 1.05) * H - 20
            cx = x * W + 22 * math.sin(t * 1.6 + phase)
            d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=int(200 * strength))
        img.paste(Image.new("RGB", (W, H), WHITE), (0, 0), snow.filter(ImageFilter.GaussianBlur(1.6)))
        spots = json.loads((FRAMES / f"{n:04d}.json").read_text())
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
