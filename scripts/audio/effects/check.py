# /// script
# requires-python = ">=3.12"
# dependencies = ["numpy==2.3.5", "scipy==1.16.3", "matplotlib==3.10.7"]
# ///
"""Check public/audio/sfx.ogg against sfx.json, from the decoded file only.

Run: uv run scripts/audio/effects/check.py   (exit code 1 if anything fails)
Writes a sheet of spectrograms to review-out/audio/effects.png.
"""

import json
import sys

import matplotlib
import numpy as np
from dsp import SR, decode, midi, momentary_max, n, strongest, true_peak
from render import CEILINGS, GAP, JSON, LEVELS, OGG
from scipy import signal
from sources import ROOT

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402

# id: (variants, group, offset in dB, longest duration in s)
WANTED = {
    "tap": (3, "interface", -2.5, 0.16), "back": (1, "interface", -1.5, 0.2),
    "open": (1, "interface", -0.5, 0.2), "toggle-on": (1, "interface", 0, 0.2),
    "toggle-off": (1, "interface", 0, 0.2), "denied": (1, "interface", 0, 0.3),
    "select": (1, "interface", 0, 0.2), "buy": (1, "interface", 3, 0.8),
    "coins": (1, "interface", 2, 0.6), "equip": (1, "interface", 1.5, 0.5),
    "upgrade": (1, "interface", 4, 1.0), "count": (1, "play", -1, 0.4), "go": (1, "event", 0, 1.0),
    "splash": (2, "event", 0, 0.9), "whoosh": (2, "event", -1, 0.9), "whoosh-end": (1, "play", 0, 0.6),
    "cheer": (2, "event", 0, 1.6), "quirk-good": (1, "play", 0, 0.9), "quirk-silly": (1, "play", -1, 0.9),
    "swap": (1, "play", 0, 0.8), "lead": (1, "event", -1.5, 1.0), "boing": (2, "play", 0, 0.8),
    "magnet": (1, "play", 0, 0.8), "golden": (1, "event", 0, 1.6), "acorn": (1, "interface", 1, 1.0),
    "star-1": (1, "event", -1.5, 0.8), "star-2": (1, "event", -1, 0.8), "star-3": (1, "event", 0, 1.5),
    "step-soft": (4, "movement", 0, 0.2), "step-hard": (4, "movement", 0, 0.2),
    "paddle": (3, "movement", 1, 0.3), "flap": (3, "movement", 1, 0.3), "climb": (4, "movement", 0, 0.2),
    "box-shake": (1, "play", -1, 1.0), "box-open": (1, "event", -2, 1.0), "reveal": (1, "event", 0, 1.6),
    "reveal-rare": (1, "event", 0, 2.2),
    **{
        f"critter-{c}": (1, "critter", -1 if c == "hedgehog" else 0, 1.2)
        for c in ("beaver", "fox", "flying-squirrel", "otter", "hare", "goat")
        + ("red-panda", "puffin", "hedgehog", "barn-owl")
        + ("turtle", "frog", "koala", "bat")
        + ("pig", "cougar", "lion", "penguin", "monkey")
        + ("seal", "octopus", "reindeer", "easter-bunny", "spider")
    },
}  # fmt: skip

# Expected fundamentals: (seconds from, seconds to, MIDI number).
TUNED = {
    "acorn": [(0.03, 0.4, 72)], "count": [(0.03, 0.2, 69)], "toggle-on": [(0.07, 0.15, 81)],
    "toggle-off": [(0.07, 0.15, 74)], "select": [(0.02, 0.14, 72)],
    "star-1": [(0.03, 0.3, 76)], "star-2": [(0.03, 0.3, 79)], "star-3": [(0.03, 0.2, 84)],
    "critter-fox": [(0.03, 0.14, 64), (0.38, 0.6, 69), (0.72, 0.8, 74)],
    "critter-beaver": [(0.02, 0.1, 55), (0.5, 0.75, 60)],
    "critter-goat": [(0.02, 0.1, 67), (0.2, 0.28, 74), (0.5, 0.85, 74)],
    "critter-hare": [(0.01, 0.07, 72), (0.08, 0.19, 79), (0.62, 0.8, 86)],
    "critter-red-panda": [(0.02, 0.17, 76), (0.66, 1.0, 67)],
    "critter-puffin": [(0.03, 0.11, 67), (0.64, 0.84, 69)],
    "critter-hedgehog": [(0.02, 0.07, 84), (0.72, 0.85, 81)],
    "critter-barn-owl": [(0.08, 0.18, 74), (0.65, 0.88, 72)],
    "critter-flying-squirrel": [(0.02, 0.08, 76), (0.25, 0.31, 84)],
    "critter-penguin": [(0.38, 0.5, 69)], "critter-reindeer": [(0.54, 0.66, 86)],
}  # fmt: skip


def cents_off(x, a, b, to):
    """Cents by which a note is out, beyond what so short a stretch can resolve."""
    part = x[n(a) : n(b)]
    hz = strongest(part, midi(to - 1.5), midi(to + 1.5))
    off = 1200 * np.log2(hz / midi(to))
    blur = 15 if b - a < 0.12 else 0
    return np.sign(off) * max(0, abs(off) - blur)


def bands(x):
    """Share of energy below 250 Hz and in 2.5 to 5 kHz, and the spectral centre."""
    power = np.abs(np.fft.rfft(x)) ** 2
    hz = np.fft.rfftfreq(len(x), 1 / SR)
    total = power.sum()
    low = power[hz < 250].sum() / total
    harsh = power[(hz > 2500) & (hz < 5000)].sum() / total
    return low, harsh, (hz * power).sum() / total


def alike(a, b):
    """Highest cross-correlation of two variants, 0 to 1."""
    c = signal.fftconvolve(a, b[::-1])
    return np.abs(c).max() / np.sqrt((a**2).sum() * (b**2).sum())


def level(x):
    return 20 * np.log10(np.sqrt(np.mean(x**2)) + 1e-9) if len(x) else -180


def check(name, i, x, before, after, duration):
    _, group, trim, longest = WANTED[name]
    env = np.sqrt(np.convolve(x**2, np.ones(n(0.002)) / n(0.002), "same"))
    onset = np.argmax(env > env.max() * 0.1) / SR * 1000
    loud = momentary_max(x)
    low, harsh, centre = bands(x)
    peak = true_peak(x)
    top = 20 * np.log10(env.max())
    tests = {
        "onset": onset <= 10,
        "before": level(before) < -65,
        "after": level(after) < -65,
        "head": abs(x[0]) < 0.02,
        "tail": np.abs(x[-n(0.002) :]).max() < 10 ** ((top - 30) / 20),
        "dc": abs(x.mean()) < 0.001,
        "loudness": abs(loud - LEVELS[group] - trim) <= 1.0,
        "peak": peak <= CEILINGS.get(group, -2.5) + 1,
        "duration": 0.04 <= duration <= longest,
        "low": low < 0.5,
        "harsh": harsh < 0.3,
    }
    off = [cents_off(x, *t) for t in TUNED.get(name, [])] if i == 0 else []
    if off:
        tests["pitch"] = max(map(abs, off)) <= 20
    row = f"{name + ' ' + str(i + 1):26}{duration:5.2f}{onset:6.1f}{loud:7.1f}{peak:7.1f}"
    row += f"{100 * low:5.0f}%{100 * harsh:5.0f}%{centre:7.0f}  {'/'.join(f'{c:+.0f}' for c in off):12}"
    return row, [k for k, ok in tests.items() if not ok]


def sheet(clips):
    cols = 10
    rows = -(-len(clips) // cols)
    fig, axes = plt.subplots(rows, cols, figsize=(cols * 2.1, rows * 1.75))
    for ax in axes.flat:
        ax.axis("off")
    for ax, (name, x) in zip(axes.flat, clips):
        x = np.pad(x, (n(0.01), n(0.03)))
        hz, t, z = signal.stft(x, SR, nperseg=1024, noverlap=896)
        power = 20 * np.log10(np.abs(z) + 1e-7)
        keep = hz >= 90
        ax.pcolormesh(t, np.log2(hz[keep]), power[keep], vmin=power.max() - 65, vmax=power.max(), cmap="magma")
        wave = np.abs(x[::32])
        ax.plot(np.arange(len(wave)) * 32 / SR, 6.5 + 1.4 * wave / wave.max(), color="cyan", lw=0.6)
        for line in (250, 1000, 4000):
            ax.axhline(np.log2(line), color="white", lw=0.3, alpha=0.5)
        ax.set_title(f"{name} {len(x) / SR - 0.04:.2f}s", fontsize=7, pad=2)
        ax.set_ylim(6.5, 14.2)
    fig.tight_layout(pad=0.3)
    out = ROOT / "review-out" / "audio" / "effects.png"
    out.parent.mkdir(parents=True, exist_ok=True)
    fig.savefig(out, dpi=75)
    return out


def main() -> int:
    table = json.loads(JSON.read_text())
    audio = decode(OGG)
    bad = []
    if set(table) != set(WANTED):
        bad.append(f"ids differ: {sorted(set(table) ^ set(WANTED))}")
    print(f"{'effect':26}{'s':>5}{'on ms':>6}{'LUFS':>7}{'dBTP':>7}{'<250':>6}{'2k5-5k':>6}{'centre':>7}  cents")
    clips = []
    for name in [k for k in WANTED if k in table]:
        entries = table[name]
        if len(entries) != WANTED[name][0]:
            bad.append(f"{name}: {len(entries)} variants")
        own = []
        for i, e in enumerate(entries):
            a, b = n(e["start"]), n(e["start"] + e["duration"])
            row, fails = check(name, i, audio[a:b], audio[a - n(0.05) : a - n(0.004)], audio[b + n(0.004) : b + n(0.05)], e["duration"])
            print(row, "PASS" if not fails else "FAIL " + " ".join(fails))
            bad += [f"{name} {i + 1}: {f}" for f in fails]
            own.append(audio[a:b])
            clips.append((f"{name} {i + 1}", audio[a:b]))
        same = [alike(own[i], own[j]) for i in range(len(own)) for j in range(i)]
        if same and max(same) > 0.8:
            bad.append(f"{name}: variants too alike ({max(same):.2f})")
    spans = sorted((e["start"], e["start"] + e["duration"]) for v in table.values() for e in v)
    gap = min(b[0] - a[1] for a, b in zip(spans, spans[1:]))
    if gap < 0.06:
        bad.append(f"gap only {gap:.3f} s")
    size = OGG.stat().st_size / 1024
    if size > 900:
        bad.append(f"{size:.0f} KB")
    print(f"{len(clips)} clips, {len(table)} effects, {len(audio) / SR:.1f} s, {size:.0f} KB, smallest gap {1000 * gap:.0f} ms (asked {1000 * GAP:.0f})")
    print("sheet:", sheet(clips))
    print("PASS" if not bad else "FAIL\n  " + "\n  ".join(bad))
    return bool(bad)


if __name__ == "__main__":
    sys.exit(main())
