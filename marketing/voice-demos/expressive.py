"""Builds an expressive Hinglish voice demo by directing each phrase separately.

Each phrase gets its own pitch, speed and loudness (questions rise, key words slow down and get
louder, asides drop lower), then the phrases are joined with natural pauses and given a warm,
full sound (low-end body, presence, gentle compression, a touch of room).

Usage: python expressive.py
"""

import asyncio
import subprocess
from pathlib import Path

import edge_tts

HERE = Path(__file__).resolve().parent
WORK = HERE / "work"

# (text, pitch Hz, rate %, volume %, pause after in ms)
MADHUR = [
    ("नमस्ते!", +6, -6, +10, 380),
    ("एक छोटा सा सवाल...", -8, -14, -4, 420),
    ("क्या आप रोज़ दो बार brush करते हैं?", +10, +4, +6, 520),
    ("सच बताऊँ?", -4, -8, +0, 260),
    ("ज़्यादातर लोग brushing में बहुत जल्दी करते हैं।", -2, +6, +2, 480),
    ("कम से कम", +4, -10, +8, 120),
    ("two minutes!", +12, -18, +16, 380),
    ("soft brush और pea-sized fluoride toothpaste के साथ।", +0, +2, +2, 520),
    ("और हाँ...", +12, -12, +6, 300),
    ("हर तीन महीने में अपना toothbrush", -2, +0, +2, 120),
    ("ज़रूर बदलिए।", -6, -16, +14, 0),
]

PRABHAT = [
    ("Namaste!", +6, -6, +10, 380),
    ("Ek chhota sa sawaal...", -8, -14, -4, 420),
    ("Kya aap roz do baar brush karte hain?", +10, +4, +6, 520),
    ("Sach bataun?", -4, -8, +0, 260),
    ("Zyaadatar log brushing mein bahut jaldi karte hain.", -2, +6, +2, 480),
    ("Kam se kam", +4, -10, +8, 120),
    ("two minutes!", +12, -18, +16, 380),
    ("Soft brush aur pea-sized fluoride toothpaste ke saath.", +0, +2, +2, 520),
    ("Aur haan...", +12, -12, +6, 300),
    ("Har teen mahine mein apna toothbrush", -2, +0, +2, 120),
    ("zaroor badaliye.", -6, -16, +14, 0),
]

# Warm, full broadcast-style finish.
FINISH = (
    "highpass=f=70,"
    "equalizer=f=140:t=q:w=1.0:g=3.5,"  # chest and body
    "equalizer=f=380:t=q:w=1.4:g=-2,"  # clear the boxiness
    "equalizer=f=3200:t=q:w=1.2:g=2.5,"  # presence and clarity
    "acompressor=threshold=-20dB:ratio=3:attack=8:release=120:makeup=2,"
    "aecho=0.8:0.85:28|46:0.10|0.06,"  # a touch of room
    "loudnorm=I=-16:TP=-1.5:LRA=11"
)


def build(name: str, voice: str, lines: list[tuple[str, int, int, int, int]]) -> None:
    parts = []
    for i, (text, pitch, rate, vol, pause) in enumerate(lines):
        mp3 = WORK / f"{name}-{i:02d}.mp3"
        comm = edge_tts.Communicate(text, voice, pitch=f"{pitch:+d}Hz", rate=f"{rate:+d}%", volume=f"{vol:+d}%")
        asyncio.run(comm.save(str(mp3)))
        wav = WORK / f"{name}-{i:02d}.wav"
        # Trim the engine's own leading/trailing silence so the pauses below are the real ones.
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(mp3), "-af",
                        "silenceremove=start_periods=1:start_threshold=-45dB,areverse,"
                        "silenceremove=start_periods=1:start_threshold=-45dB,areverse,"
                        f"apad=pad_dur={pause / 1000}",
                        "-ar", "48000", "-ac", "1", str(wav)], check=True)
        parts.append(wav)
    listing = WORK / f"{name}.txt"
    listing.write_text("".join(f"file '{p.as_posix()}'\n" for p in parts), encoding="utf-8")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(listing),
                    "-af", f"adelay=200,{FINISH},apad=pad_dur=0.4", "-ar", "48000", "-b:a", "192k",
                    str(HERE / f"{name}.mp3")], check=True)


def main() -> None:
    WORK.mkdir(exist_ok=True)
    build("5-madhur-expressive", "hi-IN-MadhurNeural", MADHUR)
    build("6-prabhat-expressive", "en-IN-PrabhatNeural", PRABHAT)


if __name__ == "__main__":
    main()
