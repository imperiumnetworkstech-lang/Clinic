"""Records the AI voiceover for every scene and writes the timeline the Remotion reels follow.

Reads content/scripts.json and writes:
  public/voice/<reel>/<nn>.wav   one clip per scene (the last one is the end card)
  src/data/reels.json            scripts plus each clip's length and word timings, in seconds

Voice engines:
  kokoro  Kokoro-82M, an open-source neural voice that runs locally (kokoro-onnx package).
          Pass the folder holding kokoro-v1.0.onnx and voices-v1.0.bin as KOKORO_MODELS.
          It gives no word timings, so they are estimated from each word's length and the
          pauses its punctuation causes, inside the measured speech.
  edge    Microsoft neural voices through edge-tts, with exact word timings.

Usage: python scripts/voice.py [scripts|topics]   (reads content/<name>.json)
"""

import asyncio
import json
import os
import re
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"
SAMPLE_RATE = 24000


def save_wav(path: Path, samples: np.ndarray, rate: int) -> None:
    pcm = (np.clip(samples, -1, 1) * 32767).astype("<i2")
    with wave.open(str(path), "wb") as fh:
        fh.setnchannels(1)
        fh.setsampwidth(2)
        fh.setframerate(rate)
        fh.writeframes(pcm.tobytes())


def speech_bounds(samples: np.ndarray, rate: int) -> tuple[float, float]:
    """First and last moment the clip is louder than a quiet floor."""
    win = int(rate * 0.01)
    frames = samples[: len(samples) // win * win].reshape(-1, win)
    rms = np.sqrt((frames**2).mean(axis=1))
    loud = np.where(rms > rms.max() * 0.04)[0]
    return loud[0] * 0.01, (loud[-1] + 1) * 0.01


def estimate_words(text: str, start: float, end: float) -> list[dict]:
    """Spreads the words across the speech in proportion to length plus punctuation pauses."""
    tokens = text.split()
    weights, pauses = [], []
    for tok in tokens:
        weights.append(len(re.sub(r"[^\w']", "", tok)) + 2.5)
        pauses.append(9.0 if re.search(r"[.?!]$", tok) else 4.5 if tok.endswith(",") else 0.0)
    total = sum(weights) + sum(pauses[:-1])
    unit = (end - start) / total
    words, t = [], start
    for tok, w, p in zip(tokens, weights, pauses):
        words.append({"w": re.sub(r"[^\w'-]", "", tok), "t": round(t, 3), "d": round(w * unit, 3)})
        t += (w + p) * unit
    return words


class KokoroVoice:
    def __init__(self, name: str, speed: float) -> None:
        from kokoro_onnx import Kokoro

        models = Path(os.environ["KOKORO_MODELS"])
        self.tts = Kokoro(str(models / "kokoro-v1.0.onnx"), str(models / "voices-v1.0.bin"))
        self.name, self.speed = name, speed
        session = self.tts.sess

        class FloatSpeed:
            """The Hugging Face export wants speed as float32; kokoro-onnx sends int32 for it."""

            def get_inputs(self):  # noqa: ANN201
                return session.get_inputs()

            def run(self, names, feed):  # noqa: ANN001, ANN201
                feed = {**feed, "speed": np.asarray(feed["speed"], dtype=np.float32) * 0 + speed}
                return session.run(names, feed)

        self.tts.sess = FloatSpeed()

    def record(self, text: str, path: Path) -> tuple[float, list[dict]]:
        samples, rate = self.tts.create(text, voice=self.name, speed=self.speed, lang="en-us")
        samples = np.asarray(samples, dtype=np.float32).reshape(-1)
        start, end = speech_bounds(samples, rate)
        # Keep a breath of room either side of the speech.
        a, b = max(int((start - 0.05) * rate), 0), min(int((end + 0.12) * rate), len(samples))
        clip = samples[a:b]
        save_wav(path, clip, rate)
        offset = a / rate
        return len(clip) / rate, estimate_words(text, start - offset, end - offset)


class EdgeVoice:
    def __init__(self, name: str, speed: float) -> None:
        self.name, self.rate = name, f"{round((speed - 1) * 100):+d}%"

    def record(self, text: str, path: Path) -> tuple[float, list[dict]]:
        import edge_tts

        async def run() -> list[dict]:
            words = []
            mp3 = path.with_suffix(".mp3")
            comm = edge_tts.Communicate(text, self.name, rate=self.rate, boundary="WordBoundary")
            with mp3.open("wb") as fh:
                async for chunk in comm.stream():
                    if chunk["type"] == "audio":
                        fh.write(chunk["data"])
                    elif chunk["type"] == "WordBoundary":
                        words.append({"w": chunk["text"], "t": chunk["offset"] / 1e7, "d": chunk["duration"] / 1e7})
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(mp3), "-ar", str(SAMPLE_RATE),
                            "-ac", "1", str(path)], check=True)
            mp3.unlink()
            return words

        words = asyncio.run(run())
        end = words[-1]["t"] + words[-1]["d"] + 0.12
        return end, words


def main() -> None:
    # Which script set to record: "scripts" (awareness reels) or "topics" (treatment reels).
    name = sys.argv[1] if len(sys.argv) > 1 else "scripts"
    data = json.loads((ROOT / "content" / f"{name}.json").read_text(encoding="utf-8"))
    cfg = data["voice"]
    voice = (KokoroVoice if cfg["engine"] == "kokoro" else EdgeVoice)(cfg["name"], cfg["speed"])

    for reel in data["reels"]:
        folder = PUBLIC / "voice" / reel["id"]
        folder.mkdir(parents=True, exist_ok=True)
        lines = [s["vo"] for s in reel["scenes"]] + [data["endCard"]["vo"]]
        clips = []
        for i, line in enumerate(lines):
            path = folder / f"{i:02d}.wav"
            length, words = voice.record(line, path)
            clips.append({"src": f"voice/{reel['id']}/{path.name}", "length": round(length, 3), "words": words})
        for scene, clip in zip(reel["scenes"], clips):
            scene["voice"] = clip
        reel["endVoice"] = clips[-1]
        print(f"{reel['id']}: {sum(c['length'] for c in clips):.1f}s of speech")

    out = ROOT / "src" / "data" / ("reels.json" if name == "scripts" else f"{name}.json")
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps({"reels": data["reels"], "endCard": data["endCard"]}, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main()
