"""Makes the soundtrack from scratch: "Jingle Bells" (1857, public domain) and the sound effects.

Nothing here is a recording, so there is no music licence to worry about.
Usage: python sound.py <out.wav>
"""

import sys
import wave

import numpy as np

RATE, LENGTH = 48000, 12.05
rng = np.random.default_rng(3)
track = np.zeros((int(RATE * LENGTH), 2))
NOTES = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}


def hz(name):
    return 440 * 2 ** ((NOTES[name[0]] + 12 * int(name[-1]) - 57) / 12)


def put(at, sound, gain=1.0, pan=0.0):
    i = int(at * RATE)
    n = min(len(sound), len(track) - i)
    if n > 0:
        track[i : i + n, 0] += sound[:n] * gain * (1 - max(0, pan))
        track[i : i + n, 1] += sound[:n] * gain * (1 + min(0, pan))


def clock(seconds):
    return np.arange(int(RATE * seconds)) / RATE


def band(noise, low, high):
    f = np.fft.rfft(noise)
    k = np.fft.rfftfreq(len(noise), 1 / RATE)
    f *= 1 / (1 + (low / np.maximum(k, 1)) ** 4) / (1 + (k / high) ** 4)
    return np.fft.irfft(f, len(noise))


def bell(freq, seconds=1.6):
    """Celesta-like: a struck bar with quickly fading upper partials."""
    t = clock(seconds)
    s = sum(a * np.sin(2 * np.pi * freq * m * t) * np.exp(-t * d) for m, a, d in ((1, 1, 3.2), (2, 0.35, 5), (4, 0.28, 9), (6.7, 0.1, 18)))
    return s * np.minimum(1, t / 0.002)


def pluck(freq, seconds=0.45):
    t = clock(seconds)
    s = sum(np.sin(2 * np.pi * freq * m * t) / m**1.3 * np.exp(-t * (7 + 3 * m)) for m in range(1, 8))
    return s * np.minimum(1, t / 0.003)


def sleigh(seconds=0.22):
    t = clock(seconds)
    s = sum(np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) for f in (4210, 5130, 6240, 7350, 8420, 9870))
    return (s * 0.5 + band(rng.standard_normal(len(t)), 5000, 12000) * 2) * np.exp(-t * 17) * np.minimum(1, t / 0.004)


def pat():
    """A soft tap, as the filling is pressed in."""
    t = clock(0.12)
    return np.sin(2 * np.pi * 620 * t) * np.exp(-t * 45) + 0.3 * np.sin(2 * np.pi * 1670 * t) * np.exp(-t * 80)


def chime():
    s = np.zeros(int(RATE * 1.6))
    for i, n in enumerate(("C7", "E7", "G7", "B7", "C8")):
        b = bell(hz(n), 1.0)
        k = int(i * 0.05 * RATE)
        s[k : k + len(b)] += b * 0.4
    return s


def tune(start, beat, bars, full):
    chords = {"C": ("C3", "E4", "G4", "C5"), "G": ("G2", "D4", "G4", "B4"), "F": ("F2", "F4", "A4", "C5")}
    for i, (chord, notes) in enumerate(bars):
        at = start + i * 4 * beat
        pos = 0
        for name, beats in notes:
            put(at + pos * beat, bell(hz(name + "5")), 0.2, -0.12)
            if full:
                put(at + pos * beat, bell(hz(name + "6"), 1.0), 0.07, 0.25)
            pos += beats
        root, *rest = chords[chord]
        for b in range(4):
            if b % 2 == 0:
                put(at + b * beat, pluck(hz(root), 0.6), 0.3)
            else:
                for r in rest:
                    put(at + b * beat, pluck(hz(r)), 0.07, 0.15)
            put(at + b * beat, sleigh(), 0.05 if b % 2 else 0.035, 0.3)
            if full:
                put(at + (b + 0.5) * beat, sleigh(0.12), 0.022, -0.3)


JINGLE = ("C", [("E", 1), ("E", 1), ("E", 2)])
ALL_THE_WAY = ("C", [("E", 1), ("G", 1), ("C", 1.5), ("D", 0.5)])

LONG = ("C", [("E", 4)])
OH_WHAT_FUN = ("F", [("F", 1), ("F", 1), ("F", 1.5), ("F", 0.5)])
IT_IS_TO_RIDE = ("C", [("F", 1), ("E", 1), ("E", 1), ("E", 0.5), ("E", 0.5)])
ENDING = ("G", [("G", 1), ("G", 1), ("F", 1), ("D", 1)])

# six bars of work; the tooth is fixed exactly as the last line starts (6.2 s)
beat = 6.2 / 24
tune(0.0, beat, [JINGLE, JINGLE, ALL_THE_WAY, LONG, OH_WHAT_FUN, IT_IS_TO_RIDE, ENDING], True)
end = 28 * beat
for n, g in (("C6", 0.2), ("E5", 0.12), ("G5", 0.12), ("C5", 0.12)):
    put(end, bell(hz(n), 2.6), g)
put(end, pluck(hz("C2"), 1.4), 0.4)
# the tune comes back while the greeting and the booking line are on screen
tune(32 * beat, beat, [JINGLE, JINGLE], True)
last = 40 * beat
for n, g in (("C6", 0.2), ("E6", 0.08), ("G5", 0.12), ("C5", 0.12)):
    put(last, bell(hz(n), 2.2), g)
put(last, pluck(hz("C2"), 1.4), 0.4)
for i in range(7):
    put(last + i * beat, sleigh(0.3), 0.055 * (1 - i / 9), 0.2)

t = clock(6.1)
swish = band(rng.standard_normal(len(t)), 1800, 5200) * np.abs(np.sin(2 * np.pi * t / 0.62)) ** 1.5
put(0.02, swish * np.minimum(1, np.minimum(t, 6.1 - t) / 0.08), 0.08, 0.2)
for i in range(5):
    put(0.31 + 1.24 * i, pat(), 0.2, -0.3)
put(6.25, chime(), 0.26)
put(6.75, chime(), 0.13, 0.4)
put(8.0, chime(), 0.12, -0.2)

# a little room around it, then a safe level
for delay, g in ((0.031, 0.16), (0.053, 0.12), (0.089, 0.09), (0.137, 0.06)):
    k = int(delay * RATE)
    track[k:] += track[:-k, ::-1] * g
fade = int(0.5 * RATE)
track[-fade:] *= np.linspace(1, 0, fade)[:, None]
track = np.tanh(track / np.abs(track).max() * 1.5) * 0.85
with wave.open(sys.argv[1], "wb") as f:
    f.setnchannels(2)
    f.setsampwidth(2)
    f.setframerate(RATE)
    f.writeframes((track * 32767).astype("<i2").tobytes())
