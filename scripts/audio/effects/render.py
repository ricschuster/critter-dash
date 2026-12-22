# /// script
# requires-python = ">=3.12"
# dependencies = ["numpy==2.3.5", "scipy==1.16.3"]
# ///
"""Render every effect into public/audio/sfx.ogg and write src/audio/sfx.json.

Run: uv run scripts/audio/effects/render.py
"""

import json
import subprocess
import wave
import zlib

import numpy as np
from dsp import SR, db, decode, fade, highpass, momentary_max, n, onset, true_peak
from recipes import RECIPES
from sources import CACHE, ROOT

OGG = ROOT / "public" / "audio" / "sfx.ogg"
JSON = ROOT / "src" / "audio" / "sfx.json"

# Loudest momentary loudness (400 ms) per group, in LUFS.
LEVELS = {"event": -16, "play": -18, "critter": -18, "interface": -22, "movement": -28}
# dBTP before encoding; Opus overshoots a little. Clicks that repeat keep a low peak too,
# because loudness over 400 ms says little about a tick of 10 ms.
CEILINGS = {"movement": -9, "interface": -5}
CEILING = -2.6
GAP = 0.08
BITRATE = "80k"


def limit(x: np.ndarray, ceiling: float) -> np.ndarray:
    """Look-ahead gain dips of a few milliseconds, no clipping."""
    top = db(ceiling)
    need = np.minimum(1, top / (np.abs(x) + 1e-9))
    size = n(0.003)
    held = np.array([need[max(0, i - size) : i + size].min() for i in range(0, len(x), 8)])
    gain = np.interp(np.arange(len(x)), np.arange(0, len(x), 8), held)
    window = np.hanning(size) / np.hanning(size).sum()
    return x * np.minimum(np.convolve(np.pad(gain, size, mode="edge"), window, "same")[size:-size], 1)


def finish(x: np.ndarray, target: float, ceiling: float = CEILING) -> np.ndarray:
    """Clean, trim, level: the same last steps for every effect."""
    x = np.pad(x, (0, n(0.02)))
    x = highpass(x - x.mean(), 130)
    x = x[max(0, onset(x, -30) - n(0.001)) :]
    size = n(0.01)
    env = np.sqrt(np.convolve(x**2, np.ones(size) / size, "same"))
    last = np.nonzero(env > env.max() * db(-50))[0][-1]
    x = fade(x[: last + size], 0.0007, min(0.06, len(x) / SR / 4))
    for _ in range(4):
        x = x * db(target - momentary_max(x))
        over = true_peak(x) - ceiling
        if over > 0:
            x = limit(x, ceiling - 0.3)
    over = true_peak(x) - ceiling
    return x * db(-over) if over > 0 else x


def encode(x: np.ndarray, to) -> None:
    raw = CACHE / "sfx.wav"
    noise = np.random.default_rng(1).uniform(-0.5, 0.5, (2, len(x))).sum(0)
    with wave.open(str(raw), "wb") as f:
        f.setparams((1, 2, SR, 0, "NONE", ""))
        f.writeframes(np.round(x * 32767 + noise * (x != 0)).astype("<i2").tobytes())
    to.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-i", str(raw), "-map_metadata", "-1", "-fflags", "+bitexact"]
        + ["-flags:a", "+bitexact", "-c:a", "libopus", "-b:a", BITRATE, "-vbr", "on"]
        + ["-application", "audio", str(to)],
        check=True,
    )


def locate(decoded: np.ndarray, clip: np.ndarray, guess: int) -> int:
    """Where a clip really begins in the decoded file, by cross-correlation."""
    reach = n(0.03)
    part = decoded[guess - reach : guess + len(clip) + reach]
    return guess - reach + int(np.argmax(np.correlate(part, clip, "valid")))


def main() -> None:
    clips = []
    for name, (recipe, group, trim) in RECIPES.items():
        rng = np.random.default_rng(zlib.crc32(name.encode()))
        clips += [(name, finish(x, LEVELS[group] + trim, CEILINGS.get(group, CEILING))) for x in recipe(rng)]

    parts, starts, at = [np.zeros(n(0.1))], [], n(0.1)
    for _, x in clips:
        starts.append(at)
        # A sound starts on an Opus frame, so that its attack does not smear backwards.
        size = -(-(len(x) + n(GAP)) // 960) * 960
        parts.append(np.pad(x, (0, size - len(x))))
        at += size
    encode(np.concatenate(parts), OGG)

    decoded = decode(OGG)
    table: dict[str, list] = {}
    for (name, x), guess in zip(clips, starts):
        start = locate(decoded, x, guess)
        entry = {"start": round(start / SR, 4), "duration": round(len(x) / SR, 4), "gain": 1}
        table.setdefault(name, []).append(entry)
    JSON.parent.mkdir(parents=True, exist_ok=True)
    JSON.write_text(layout(table))
    print(f"{len(clips)} clips, {len(table)} effects, {at / SR:.1f} s, {OGG.stat().st_size / 1024:.0f} KB")


def layout(table: dict) -> str:
    """JSON as Biome formats it."""
    rows = []
    for i, (name, entries) in enumerate(table.items(), 1):
        items = [json.dumps(e)[1:-1] for e in entries]
        one = f'  "{name}": [' + ", ".join(f"{{ {i} }}" for i in items) + "]"
        if len(one) + (i < len(table)) > 80:
            one = f'  "{name}": [\n' + ",\n".join(f"    {{ {i} }}" for i in items) + "\n  ]"
        rows.append(one)
    return "{\n" + ",\n".join(rows) + "\n}\n"


if __name__ == "__main__":
    main()
