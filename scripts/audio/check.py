# /// script
# requires-python = ">=3.12"
# dependencies = ["numpy==2.4.1", "scipy==1.17.0", "soundfile==0.13.1", "matplotlib==3.10.8"]
# ///
"""Measures the encoded music: uv run scripts/audio/check.py <id ...|all> [-v]. See README.md."""

import concurrent.futures
import json
import multiprocessing
import os
import re
import subprocess
import sys

os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")

import numpy as np
from render import JSON, OUT, REPO, pieces
from scipy import ndimage, signal

RATE = 48000
BANDS = [(40, 120), (120, 250), (250, 500), (500, 1000), (1000, 2500), (2500, 5000), (5000, 10000), (10000, 18000)]
# Share of each band in dB, lowest and highest. From seven well-liked CC0 game tracks, a
# little widened; missing air is no fault, so the top bands have no lowest value.
LIMITS = [(-22, -2), (-20, -4), (-12, -2), (-13, -2), (-20.5, -5), (-35, -14), (-99, -19), (-99, -25)]


def decode(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-f", "f32le", "-ar", "48000", "-ac", "2", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, "<f4").reshape(-1, 2)


def ebur128(x):
    """Loudness and true peak by ffmpeg, as a second opinion on our own meter."""
    text = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-f", "f32le", "-ar", "48000", "-ac", "2", "-i", "-",
                           "-af", "ebur128=peak=true", "-f", "null", "-"], input=x.tobytes(), capture_output=True).stderr.decode()
    text = text[text.rfind("Summary"):]
    return (float(re.search(r"I:\s+(-?[\d.]+|-inf)", text)[1]), float(re.search(r"Peak:\s+(-?[\d.]+)", text)[1]))


def chroma(x, times):
    """Pitch class energy in each window between times, 130 to 2100 Hz."""
    mono = x.mean(axis=1)
    out = []
    for a, b in times:
        seg = mono[int(a * RATE): int(b * RATE)]
        size = 2 ** 17
        spec = np.abs(np.fft.rfft(seg * np.hanning(len(seg)), size)) ** 2
        hz = np.arange(len(spec)) * RATE / size
        keep = (hz > 130) & (hz < 2100)
        midi = 69 + 12 * np.log2(hz[keep] / 440)
        near = np.round(midi)
        inside = np.abs(midi - near) < 0.35
        out.append(np.bincount(near[inside].astype(int) % 12, np.sqrt(spec[keep][inside]), 12))
    return np.array(out)


def tuning(x):
    """Offset of the whole mix from A = 440 in cents."""
    mono = x.mean(axis=1)
    size = 2 ** 16
    freqs, _, spec = signal.stft(mono, RATE, nperseg=size // 2, nfft=size, noverlap=size // 4)
    power = np.abs(spec) ** 2
    lo, hi = np.searchsorted(freqs, [250, 1500])
    band = power[lo:hi]
    peak = (band == ndimage.maximum_filter1d(band, 9, axis=0)) & (band > band.max(axis=0) * 0.03)
    k, t = np.nonzero(peak)
    k += lo
    a, b, c = (np.log(power[k + d, t] + 1e-20) for d in (-1, 0, 1))
    midi = 69 + 12 * np.log2((k + 0.5 * (a - c) / (a - 2 * b + c)) * RATE / size / 440)
    off = (midi - np.round(midi)) * 100
    w = np.sqrt(power[k, t])
    order = np.argsort(off)
    share = np.cumsum(w[order]) / w.sum()
    return off[order][np.searchsorted(share, 0.5)], w[np.abs(off) > 25].sum() / w.sum()


def score_notes(piece, stretch):
    """[start, end, MIDI, velocity, track] of all pitched notes."""
    out = []
    for track in piece.tracks.values():
        if track.instrument.pitched and (stretch or not track.stretch):
            for e, start, end, vel in piece.performance(track):
                out.append((start, end, e.pitch, vel, track.name, 10 ** (track.level / 20)))
    return out


def clashes(piece):
    """Semitones and minor ninths held together by two tracks, where one is not in the chord."""
    notes = sorted(score_notes(piece, True))
    beat = 60 / piece.bpm
    found = []
    for i, a in enumerate(notes):
        for b in notes[i + 1:]:
            if b[0] >= a[1]:
                break
            both = min(a[1], b[1]) - b[0]
            if a[4] != b[4] and abs(a[2] - b[2]) in (1, 13) and both > 0.6 * beat:
                chord = piece.chord_at(b[0] / beat + 0.02)
                if any(n[2] % 12 not in chord.pcs for n in (a, b)):
                    found.append((round(b[0] / beat / piece.beats + 1, 2), chord.symbol, a[4], a[2], b[4], b[2]))
    return found


def out_of_range(piece):
    found = set()
    for track in piece.tracks.values():
        inst = track.instrument
        if inst.pitched:
            found |= {(track.name, e.pitch) for e in track.events if not inst.low <= e.pitch <= inst.high}
    return sorted(found)


def onsets(x, piece, stretch, shift):
    """Median and 90th percentile distance (ms) of clearly heard attacks from the written ones."""
    hop = 240
    mono = x.mean(axis=1)
    _, _, spec = signal.stft(mono, RATE, nperseg=1024, noverlap=1024 - hop, boundary=None)
    log = np.log1p(200 * np.abs(spec))
    flux = np.maximum(0, np.diff(log, axis=1)).sum(axis=0)
    at = np.arange(1, len(flux) + 1) * hop / RATE + 512 / RATE - 0.005
    flux = flux / np.median(flux)
    peaks, _ = signal.find_peaks(flux, height=3.5, distance=12, prominence=1.0)
    heard = at[peaks]
    written = np.unique([round(s + shift, 3) for t in piece.tracks.values() if stretch or not t.stretch
                         for _, s, _, _ in piece.performance(t)])
    gaps = np.array([written[np.argmin(np.abs(written - h))] - h for h in heard])
    return float(np.median(-gaps) * 1000), float(np.percentile(np.abs(gaps), 90) * 1000), len(heard)


def picture(name, x, marks):
    import matplotlib

    matplotlib.use("Agg")
    import matplotlib.pyplot as plt

    mono = x.mean(axis=1)
    f, t, spec = signal.stft(mono, RATE, nperseg=4096, noverlap=2048)
    db = 20 * np.log10(np.abs(spec) + 1e-9)
    fig, (top, low) = plt.subplots(2, 1, figsize=(16, 8), height_ratios=[3, 1], sharex=True)
    top.pcolormesh(t, f, db, vmin=-110, vmax=-30, cmap="magma", shading="auto", rasterized=True)
    top.set_yscale("log")
    top.set_ylim(40, 18000)
    top.set_ylabel("Hz")
    top.set_title(name)
    size = RATE // 10
    n = len(x) // size
    rms = 10 * np.log10((x[: n * size] ** 2).sum(axis=1).reshape(n, size).mean(axis=1) + 1e-9)
    low.plot(np.arange(n) / 10, rms, lw=0.8)
    low.set_ylim(-50, -5)
    low.set_ylabel("dB")
    for m in marks:
        top.axvline(m, color="w", lw=0.4, alpha=0.5)
        low.axvline(m, color="k", lw=0.4, alpha=0.5)
    path = REPO / "review-out" / "audio" / f"{name}.png"
    path.parent.mkdir(parents=True, exist_ok=True)
    fig.savefig(path, dpi=70, bbox_inches="tight")


def check(name):
    piece = pieces()[name]()
    info = json.loads(JSON.read_text())[name]
    rows = []
    notes = []

    def row(what, value, ok):
        rows.append((what, value, ok))

    whole = decode(OUT / f"{name}.ogg")
    layers = [("", whole)]
    if info.get("stretch"):
        extra = decode(OUT / f"{name}-stretch.ogg")
        n = min(len(extra), len(whole))
        row("same length", f"{(len(extra) - len(whole)) / 48:+.1f} ms", abs(len(extra) - len(whole)) < 48)
        layers.append(("+stretch", whole[:n] + extra[:n]))
    size = sum((OUT / f"{name}{s}.ogg").stat().st_size for s in ("", "-stretch")[: len(layers)])
    for label, x in layers:
        if piece.loop:
            a, b = round(info["loopStart"] * RATE), round(info["loopEnd"] * RATE)
            body = x[a:b]
            if not label:
                want = piece.seconds(piece.total_beats)
                row("length", f"{(b - a) / RATE:.2f} s", abs((b - a) / RATE - want) < 1e-3 and 35 <= want <= 70.5)
            row("guard" + label, f"{(len(x) - b) / RATE:.3f} s", len(x) - b >= 0.24 * RATE)
            # As the player hears it: ... body end | body start ...
            joined = np.concatenate([body[-RATE:], body[:RATE]]).mean(axis=1)
            step = np.abs(np.diff(joined))
            jump = step[RATE - 1] / (np.percentile(step[RATE - 2400: RATE + 2400], 99) + 1e-9)
            row("seam jump" + label, f"{jump:.2f}", jump < 1.5)
            # Against the file's own unbroken run across the loop end.
            straight = np.concatenate([x[b - RATE: b], x[b:]]).mean(axis=1)
            m = min(len(straight), RATE + int(0.2 * RATE))
            s1 = np.abs(np.fft.rfft(joined[RATE - 4096: RATE + 4096] * np.hanning(8192)))
            s2 = np.abs(np.fft.rfft(straight[: m][RATE - 4096: RATE + 4096] * np.hanning(8192)))
            strong = s2 > s2.max() / 30
            dist = float(np.sqrt(np.mean((20 * np.log10(s1[strong] / s2[strong])) ** 2)))
            row("seam spectrum" + label, f"{dist:.1f} dB", dist < 3)
        else:
            body = x
            row("length", f"{len(x) / RATE:.2f} s", abs(len(x) / RATE - info["duration"]) < 0.02)
            row("tail end", f"{20 * np.log10(np.abs(x[-480:]).max() + 1e-9):.0f} dB", np.abs(x[-480:]).max() < 0.003)
        loud, peak = ebur128(np.ascontiguousarray(body))
        if label:
            row("LUFS" + label, f"{loud:.1f}", -17.6 <= loud <= -15.5)
        else:
            row("LUFS", f"{loud:.1f}", abs(loud - piece.lufs) <= 0.6)
        row("true peak" + label, f"{peak:.1f}", peak <= -1.5)
        rms = np.sqrt((body[: len(body) // 2400 * 2400] ** 2).mean(axis=1).reshape(-1, 2400).mean(axis=1))
        quiet = np.max(np.diff(np.concatenate([[-1], np.nonzero(rms > 0.003)[0], [len(rms)]]))) * 0.05
        if piece.loop:
            row("longest silence" + label, f"{quiet:.2f} s", quiet < 0.6)
        freqs, psd = signal.welch(body.mean(axis=1), RATE, nperseg=8192)
        power = np.array([psd[(freqs >= lo) & (freqs < hi)].sum() for lo, hi in BANDS])
        total = psd[freqs >= 30].sum()
        db = 10 * np.log10(power / total)
        far = [f"{b[0]}-{b[1]} Hz: {d:.0f}, not in {lo} to {hi}" for b, d, (lo, hi) in zip(BANDS, db, LIMITS) if not lo <= d <= hi]
        row("bands" + label, " ".join(f"{d:.0f}" for d in db), not far)
        notes += [f"band {f}" for f in far]
        above = psd[freqs >= 200].sum() / total
        row("above 200 Hz" + label, f"{above:.0%}", above > 0.5)
        harsh = 10 * np.log10(psd[(freqs >= 2500) & (freqs < 5000)].sum() / psd[(freqs >= 300) & (freqs < 2500)].sum())
        row("harshness" + label, f"{harsh:.1f} dB", harsh < -8)
        corr = np.corrcoef(body[:, 0], body[:, 1])[0, 1]
        balance = 10 * np.log10((body[:, 0] ** 2).mean() / (body[:, 1] ** 2).mean())
        row("stereo" + label, f"corr {corr:.2f}, L-R {balance:+.1f}", 0.3 < corr < 0.98 and abs(balance) < 2)
        # Chords: compare each half bar with the notes that were written there.
        half = piece.beats / 2
        shift = 0 if piece.loop else 0.03
        spans = [(piece.seconds(i * half) + shift, piece.seconds((i + 1) * half) + shift) for i in range(int(piece.total_beats / half))]
        spans = [s for s in spans if s[1] <= len(body) / RATE]
        heard = chroma(body, spans)
        want = np.zeros((len(spans), 12))
        for start, end, midi, vel, _, gain in score_notes(piece, bool(label)):
            for i, (s, e) in enumerate(spans):
                both = min(e, end - 0 + shift + 0.15) - max(s, start + shift)
                if both > 0:
                    for h, g in ((0, 1), (12, 0.5), (19, 0.3), (28, 0.12)):
                        want[i, (midi + h) % 12] += both * gain * g * 10 ** (1.1 * (vel - 0.7))
        fits = [np.corrcoef(h, w)[0, 1] for h, w in zip(heard, want) if w.sum() > 0]
        bad = [f"{i / 2 + 1:.1f}" for i, f in enumerate(fits) if f < 0.5]
        row("notes heard" + label, f"mean {np.mean(fits):.2f}, low {min(fits):.2f}", np.mean(fits) > 0.8 and len(bad) <= len(fits) * 0.05)
        if bad:
            notes.append("weak note match at bars " + " ".join(bad))
        cents, off = tuning(body)
        row("tuning" + label, f"{cents:+.0f} c, {off:.0%} off", abs(cents) < 6 and off < 0.12)
        median, wide, count = onsets(body, piece, bool(label), shift)
        row("attacks" + label, f"{median:+.0f} ms, 90% in {wide:.0f} ({count})", abs(median) < 12 and wide < 35)
        picture(name + label, body, [piece.seconds(i * piece.beats) + shift for i in range(piece.bars)])
    found = clashes(piece)
    row("semitone clashes", str(len(found)), len(found) <= 2)
    notes += [f"clash bar {f[0]} {f[1]}: {f[2]} {f[3]}, {f[4]} {f[5]}" for f in found[:12]]
    wrong = out_of_range(piece)
    row("out of range", str(len(wrong)), not wrong)
    notes += [f"out of range: {w}" for w in wrong]
    row("size", f"{size / 1000:.0f} kB", size < 760_000)
    return name, rows, notes


def main(args):
    verbose = "-v" in args
    wanted = [a for a in args if a != "-v"]
    known = json.loads(JSON.read_text())
    names = [n for n in pieces() if n in known] if wanted == ["all"] else wanted
    if not names:
        sys.exit("usage: check.py <id ...|all> [-v]")
    failed = total = 0
    context = multiprocessing.get_context("spawn")
    with concurrent.futures.ProcessPoolExecutor(min(4, len(names)), mp_context=context) as pool:
        for name, rows, notes in pool.map(check, names):
            wrong = [r for r in rows if not r[2]]
            failed += len(wrong)
            print(f"\n{name}: {'PASS' if not wrong else 'FAIL'} ({len(rows) - len(wrong)}/{len(rows)})")
            for what, value, ok in rows:
                if verbose or not ok or len(names) == 1:
                    print(f"  {'pass' if ok else 'FAIL'}  {what:26} {value}")
            for n in notes:
                print(f"        {n}")
    total = sum(f.stat().st_size for f in OUT.glob("*.ogg"))
    print(f"\nall music {total / 1e6:.2f} MB; {'all PASS' if not failed else f'{failed} FAIL'}")
    sys.exit(bool(failed))


if __name__ == "__main__":
    main(sys.argv[1:])
