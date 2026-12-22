"""Small signal tools for the effects. Everything is mono, 48 kHz, float64."""

import subprocess
from functools import lru_cache

import numpy as np
from scipy import signal
from sources import path_of

SR = 48000


def n(seconds: float) -> int:
    return int(round(seconds * SR))


def midi(m: float) -> float:
    return 440.0 * 2 ** ((m - 69) / 12)


def db(x: float) -> float:
    return 10 ** (x / 20)


def decode(path) -> np.ndarray:
    """Any audio file as mono 48 kHz."""
    out = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(path), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
        check=True,
        capture_output=True,
    ).stdout
    return np.frombuffer(out, dtype="<f4").astype(np.float64)


@lru_cache(maxsize=None)
def _raw(ref: str) -> np.ndarray:
    return decode(path_of(ref))


# ---- measuring


def _k_weight(x: np.ndarray) -> np.ndarray:
    """ITU-R BS.1770 K weighting at 48 kHz."""
    y = signal.lfilter(
        [1.53512485958697, -2.69169618940638, 1.19839281085285],
        [1, -1.69065929318241, 0.73248077421585],
        x,
    )
    return signal.lfilter([1, -2, 1], [1, -1.99004745483398, 0.99007225036621], y)


def momentary_max(x: np.ndarray, window: float = 0.4) -> float:
    """Loudest momentary loudness in LUFS. Short sounds count as padded with silence."""
    size = n(window)
    y = _k_weight(np.pad(x, (size, size))) ** 2
    total = np.concatenate(([0], np.cumsum(y)))
    mean = (total[size:] - total[:-size]) / size
    return -0.691 + 10 * np.log10(mean.max() + 1e-12)


def true_peak(x: np.ndarray) -> float:
    return 20 * np.log10(np.abs(signal.resample_poly(x, 4, 1)).max() + 1e-12)


def onset(x: np.ndarray, level: float = -30) -> int:
    """First sample that comes within `level` dB of the peak."""
    return int(np.argmax(np.abs(x) > np.abs(x).max() * db(level)))


def pitch(x: np.ndarray, lo: float = 60, hi: float = 2500) -> float:
    """Fundamental in Hz by normalised autocorrelation (McLeod)."""
    x = x - x.mean()
    size = len(x)
    spec = np.fft.rfft(x, 2 * size)
    acf = np.fft.irfft(np.abs(spec) ** 2)[:size]
    power = np.concatenate(([0], np.cumsum(x**2)))
    lags = np.arange(size)
    norm = power[size - lags] + power[size] - power[lags]
    nsdf = 2 * acf / (norm + 1e-12)
    a, b = max(2, int(SR / hi)), min(int(SR / lo), size - 2)
    peaks = [i for i in range(a, b) if nsdf[i] > nsdf[i - 1] and nsdf[i] >= nsdf[i + 1]]
    if not peaks:
        return 0.0
    best = max(nsdf[i] for i in peaks)
    i = next(i for i in peaks if nsdf[i] > 0.9 * best)
    left, mid, right = nsdf[i - 1], nsdf[i], nsdf[i + 1]
    shift = 0.5 * (left - right) / (left - 2 * mid + right)
    return SR / (i + shift)


def strongest(x: np.ndarray, lo: float = 60, hi: float = 5000) -> float:
    """Frequency of the strongest partial: the pitch of a bar, bell or block."""
    size = 1 << 17
    spec = np.abs(np.fft.rfft(x * np.hanning(len(x)), max(size, len(x))))
    freqs = np.fft.rfftfreq(max(size, len(x)), 1 / SR)
    keep = (freqs >= lo) & (freqs <= hi)
    return float(freqs[keep][np.argmax(spec[keep])])


# ---- shaping


def highpass(x, hz, order=2):
    return signal.sosfilt(signal.butter(order, hz, "high", fs=SR, output="sos"), x)


def lowpass(x, hz, order=2):
    return signal.sosfilt(signal.butter(order, hz, "low", fs=SR, output="sos"), x)


def bandpass(x, lo, hi, order=2):
    return signal.sosfilt(signal.butter(order, [lo, hi], "band", fs=SR, output="sos"), x)


def bell(x, hz, gain, q=0.9):
    """Peaking equaliser, `gain` in dB."""
    a = 10 ** (gain / 40)
    w = 2 * np.pi * hz / SR
    alpha = np.sin(w) / (2 * q)
    b = [1 + alpha * a, -2 * np.cos(w), 1 - alpha * a]
    c = [1 + alpha / a, -2 * np.cos(w), 1 - alpha / a]
    return signal.lfilter(np.array(b) / c[0], np.array(c) / c[0], x)


def fade(x, start=0.0, end=0.0):
    """Raised-cosine fades, in seconds."""
    y = x.copy()
    a, b = min(n(start), len(y)), min(n(end), len(y))
    if a:
        y[:a] *= 0.5 - 0.5 * np.cos(np.pi * np.arange(a) / a)
    if b:
        y[-b:] *= 0.5 + 0.5 * np.cos(np.pi * np.arange(1, b + 1) / b)
    return y


def decay(x, t60):
    """Extra exponential damping: 60 dB down after `t60` seconds."""
    return x * 10 ** (-3 * np.arange(len(x)) / n(t60))


def curve(points, length):
    """Straight lines through (seconds, value) points."""
    t, v = zip(*points)
    return np.interp(np.arange(length) / SR, t, v)


def shift(x, semitones):
    """Resample: pitch and speed together, as a tape or a bigger bar would."""
    if abs(semitones) < 1e-4:
        return x
    at = np.arange(0, len(x) - 1, 2 ** (semitones / 12))
    if semitones > 0:
        x = signal.sosfiltfilt(
            signal.butter(6, 0.92 / 2 ** (semitones / 12), output="sos"), x
        )
    return _read(x, at)


def warp(x, semitones):
    """Resample along a pitch curve (one value per output sample)."""
    at = np.cumsum(2 ** (np.asarray(semitones) / 12))
    return _read(x, at[at < len(x) - 1])


def _read(x, at):
    """Cubic (Catmull-Rom) interpolation at fractional positions."""
    i = at.astype(int)
    f = at - i
    p = np.pad(x, (1, 3))
    a, b, c, d = p[i], p[i + 1], p[i + 2], p[i + 3]
    return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))


def room(x, amount=-17.0, t60=0.28, seed=3):
    """A small wooden room around a sound, so that all effects share one place."""
    rng = np.random.default_rng(seed)
    size = n(t60)
    tail = rng.standard_normal(size) * 10 ** (-3 * np.arange(size) / size)
    tail[: n(0.004)] = 0
    tail = highpass(lowpass(tail, 3800, 1), 300)
    tail /= np.sqrt(np.sum(tail**2))
    wet = signal.fftconvolve(x, tail)
    wet[: len(x)] += x / db(amount)
    return wet * db(amount)


def norm(x, peak=1.0):
    return x * peak / (np.abs(x).max() + 1e-12)


def soft(x, drive=1.0):
    """Gentle rounding of peaks."""
    return np.tanh(x * drive) / drive


def mix(*layers):
    """Sum of (signal, start in seconds, gain in dB)."""
    parts = [(np.asarray(x), n(at), db(gain)) for x, at, gain in layers]
    out = np.zeros(max(at + len(x) for x, at, _ in parts))
    for x, at, gain in parts:
        out[at : at + len(x)] += x * gain
    return out


@lru_cache(maxsize=None)
def _clean(ref):
    """A recording without DC and rumble, capped at 12 s."""
    x = _raw(ref)[: n(12)]
    return highpass(x - x.mean(), 40)


def take(ref, length=None, at=None, level=-34, peak=True):
    """A recording, trimmed to its onset (or to `at` seconds), peak 1."""
    x = _clean(ref)
    begin = max(0, onset(x, level) - n(0.0008)) if at is None else n(at)
    x = x[begin:]
    if length:
        x = fade(x[: n(length)], 0, min(0.35 * length, 0.25))
    x = fade(x, 0.0008, 0.004)
    return norm(x) if peak else x


@lru_cache(maxsize=None)
def tuning(ref, bar=False):
    """Measured pitch of a recording as a MIDI number (file names are not trusted)."""
    x = _clean(ref)
    i = onset(x, -20)
    if bar:
        hz = strongest(x[i + n(0.02) : i + n(0.5)])
    else:
        frames = [x[i + n(t) : i + n(t + 0.06)] for t in np.arange(0.06, 0.42, 0.04)]
        hz = float(np.median([pitch(f) for f in frames if len(f) == n(0.06)]))
    return 69 + 12 * np.log2(hz / 440)


def note(ref, to, length=None, bar=False, cents=0.0, **kw):
    """A recording re-tuned from its measured pitch to MIDI note `to`."""
    by = to + cents / 100 - tuning(ref, bar)
    if abs(by) > 9:
        raise ValueError(f"{ref}: {by:.1f} semitones is too far")
    x = shift(take(ref, **kw), by)
    return norm(fade(x[: n(length)], 0, min(0.35 * length, 0.25)) if length else x)


def phrase(pick, notes, tail=0.05):
    """Play a line on a wind instrument.

    `pick(midi)` names the recording for a pitch. Each note is a dict: `at`, `to`, `len`
    (seconds), `gain` (dB), `legato` (joined to the note before, no new attack), `shape`
    ((0..1, level) points over the note), `bend` ((0..1, semitones) points).
    """
    layers = []
    for one in notes:
        ref = pick(one["to"])
        legato = one.get("legato", False)
        size = n(one["len"] + (0.025 if legato else 0))
        x = take(ref, level=-13, peak=False)
        x = x[n(0.3) :] if legato else x
        t = np.linspace(0, 1, size)
        bend = np.interp(t, *zip(*one.get("bend", [(0, 0), (1, 0)])))
        y = warp(x, one["to"] - tuning(ref) + bend)[:size]
        y = y / np.sqrt(np.mean(y**2)) * np.interp(t[: len(y)], *zip(*one.get("shape", [(0, 1), (1, 0.8)])))
        y = fade(y, 0.025 if legato else 0.002, one.get("off", tail))
        layers.append((y, one["at"] - (0.025 if legato else 0), one.get("gain", 0)))
    return norm(mix(*layers))
