"""Downloads and prepares the treatment footage listed in content/footage.json.

Videos land in public/footage/n/<id>.mp4 and photos in public/footage/p/<id>.jpg:
'cover' is cropped to fill 1080x1920, 'band' keeps the landscape shot whole at 16:9.
Downloads are cached in $FOOTAGE_CACHE (default: D:/edc-pdf-tools/stock/src).
Usage (in marketing/reels-studio): python scripts/footage.py
"""
import json
import os
import subprocess
import urllib.request
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
CACHE = Path(os.environ.get("FOOTAGE_CACHE", "D:/edc-pdf-tools/stock/src"))
UA = {"User-Agent": "Mozilla/5.0"}


def fetch(url: str, dest: Path) -> Path:
    if not dest.exists():
        dest.parent.mkdir(parents=True, exist_ok=True)
        with urllib.request.urlopen(urllib.request.Request(url, headers=UA)) as res:
            dest.write_bytes(res.read())
    return dest


def size(path: Path) -> tuple[int, int]:
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", str(path)],
        capture_output=True, text=True, check=True,
    ).stdout.strip().split(",")
    return int(out[0]), int(out[1])


def video(item: dict) -> None:
    out = ROOT / "public/footage/n" / f"{item['id']}.mp4"
    if out.exists():
        return
    src = fetch(item["src"], CACHE / f"{item['id']}.mp4")
    w, h = size(src)
    if item["fit"] == "band":
        vf = "scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720"
    else:
        fx = item.get("focusX", 0.5)
        cw = min(w, round(h * 9 / 16))
        x = round(max(0, min(w - cw, w * fx - cw / 2)))
        vf = f"crop={cw}:{min(h, round(cw * 16 / 9))}:{x}:0,scale=1080:1920"
    out.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", str(src), "-an", "-vf", f"{vf},fps=30,setsar=1",
         "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(out)],
        check=True,
    )


def photo(item: dict) -> None:
    out = ROOT / "public/footage/p" / f"{item['id']}.jpg"
    if out.exists():
        return
    url = f"https://images.pexels.com/photos/{item['id']}/pexels-photo-{item['id']}.jpeg?auto=compress&cs=tinysrgb&h=2600"
    im = Image.open(fetch(url, CACHE / f"{item['id']}.jpg")).convert("RGB")
    ratio, target = (16 / 9, (1600, 900)) if item["fit"] == "band" else (9 / 16, (1188, 2112))
    w, h = im.size
    if w / h > ratio:
        cw = round(h * ratio)
        x = round(max(0, min(w - cw, w * item.get("focusX", 0.5) - cw / 2)))
        im = im.crop((x, 0, x + cw, h))
    else:
        ch = round(w / ratio)
        y = round((h - ch) * item.get("focusY", 0.5))
        im = im.crop((0, y, w, y + ch))
    out.parent.mkdir(parents=True, exist_ok=True)
    im.resize(target, Image.LANCZOS).save(out, quality=90)


def main() -> None:
    spec = json.loads((ROOT / "content/footage.json").read_text(encoding="utf-8"))
    for item in spec["videos"]:
        video(item)
        print("video", item["id"])
    for item in spec["photos"]:
        photo(item)
        print("photo", item["id"])


if __name__ == "__main__":
    main()
