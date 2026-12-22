"""Sample libraries: download at a pinned commit, measure, and hand out ready samples.

File names are not trusted for the octave. Every pitched file is measured; the folder
votes on its octave convention, and each file gets its own tuning correction in cents.
"""

import concurrent.futures
import fnmatch
import hashlib
import json
import re
import urllib.parse
import urllib.request
from functools import lru_cache
from pathlib import Path

import numpy as np
import soundfile
from scipy import signal

from .theory import name_of

RATE = 48000
REPO = Path(__file__).resolve().parents[3]
CACHE = REPO / ".audio-cache" / "music"

LIBRARIES = {
    "vsco": ("sgossner/VSCO-2-CE", "440300901dfe9275fd84e0b7763af1f8443ae62e"),
    "vcsl": ("sgossner/VCSL", "c1ea7bcc3c7309650ab0da9d15c9cd1fbc4a4c7e"),
    "uke": ("freepats/ukulele1", "86d345f6f7b79a106ace98eca0da19b087786dba"),
}

ANALYSIS_VERSION = 5
LAYERS = ["ppp", "pp", "p", "soft", "quiet", "mp", "medium", "med", "mf", "f", "loud", "ff", "fff"]


def _get(url):
    request = urllib.request.Request(url, headers={"User-Agent": "sample-fetch"})
    with urllib.request.urlopen(request, timeout=120) as reply:
        return reply.read()


@lru_cache(None)
def listing(lib):
    """All file paths of a library."""
    repo, commit = LIBRARIES[lib]
    path = CACHE / f"{lib}-{commit[:10]}.json"
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        tree = json.loads(_get(f"https://api.github.com/repos/{repo}/git/trees/{commit}?recursive=1"))
        if tree.get("truncated"):
            raise RuntimeError(f"file list of {repo} is cut off")
        names = [t["path"] for t in tree["tree"] if t["type"] == "blob"]
        path.write_text(json.dumps(names))
    return json.loads(path.read_text())


def fetch(lib, name):
    repo, commit = LIBRARIES[lib]
    path = CACHE / "samples" / lib / name
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        data = _get(f"https://raw.githubusercontent.com/{repo}/{commit}/{urllib.parse.quote(name)}")
        part = path.with_name(f"{path.name}.{hashlib.md5(str(path).encode()).hexdigest()[:6]}.part")
        part.write_bytes(data)
        part.replace(path)
    return path


def nominal(stem):
    """MIDI note by file name (its octave may be off), or None."""
    m = re.search(r"(?:^|[_ ])([A-G]#?)(-?\d)(?=_|$)", stem)
    if not m:
        return None
    pc = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}[m[1][0]] + len(m[1]) - 1
    return pc + 12 * (int(m[2]) + 1)


def layer(stem):
    """Rank of the velocity layer in a file name (only its order counts)."""
    m = re.search(r"(?:^|_)vl?(\d)(?:_|$)", stem)
    if m:
        return int(m[1])
    for part in stem.lower().split("_"):
        part = re.sub(r"\d+$", "", part)
        if part in LAYERS:
            return LAYERS.index(part)
    return 0


# --- measuring -----------------------------------------------------------------------


def k_weight(x, rate=RATE):
    """ITU-R BS.1770 K-weighting (exact at 48 kHz)."""
    pre = [1.53512485958697, -2.69169618940638, 1.19839281085285, 1, -1.69065929318241, 0.73248077421585]
    rlb = [1, -2, 1, 1, -1.99004745483398, 0.99007225036621]
    return signal.sosfilt(np.array([pre, rlb]), x, axis=0)


def _envelope(x, rate, ms):
    hop = rate // 1000
    n = max(1, int(ms))
    power = np.add.reduceat(x**2, np.arange(0, len(x), hop)) / hop
    return np.sqrt(np.convolve(power, np.ones(n) / n, "same"))


def _spectrum(x, rate, start, length):
    seg = x[int(start * rate): int((start + length) * rate)]
    if len(seg) < 512:
        seg = x[: max(512, len(x))]
    size = 2 ** int(np.ceil(np.log2(max(len(seg), rate)))) * 4
    return np.abs(np.fft.rfft(seg * np.hanning(len(seg)), size)), rate / size


def _yin(x, rate, low, high):
    """Fundamental by the YIN difference function."""
    n = min(len(x), int(0.35 * rate))
    x = x[:n]
    longest = min(int(rate / low), n // 2)
    size = 2 ** int(np.ceil(np.log2(2 * n)))
    f = np.fft.rfft(x, size)
    ac = np.fft.irfft(f * np.conj(f), size)[:longest]
    total = np.concatenate([[0], np.cumsum(x**2)])
    lag = np.arange(longest)
    d = total[n - lag] + (total[n] - total[lag]) - 2 * ac
    d[0] = 0
    norm = d * lag / np.maximum(np.cumsum(d), 1e-12)
    norm[0] = 1
    first = int(rate / high)
    floor = norm[first:].min()
    for t in range(first, longest - 1):
        if norm[t] < floor + 0.08 and norm[t] <= norm[t + 1]:
            return rate / t
    return rate / (first + int(np.argmin(norm[first:])))


def measure_pitch(x, rate, onset, bar):
    """Rough fundamental as a fractional MIDI note."""
    if bar:  # struck bars and tines: the fundamental is the strongest lasting partial
        spec, step = _spectrum(x, rate, onset + 0.06, 0.6)
        lo = int(55 / step)
        hz = (lo + np.argmax(spec[lo: int(6000 / step)])) * step
    else:
        hz = _yin(x[int((onset + 0.08) * rate):], rate, 28, 3200)
    return 69 + 12 * np.log2(hz / 440)


def fine_tune(x, rate, onset, midi, bar):
    """Cents the sample is above the given note."""
    spec, step = _spectrum(x, rate, onset + 0.05, 1.2)
    total = weight = 0
    for h in ([1] if bar else [1, 2, 3, 4]):
        hz = 440 * 2 ** ((midi - 69) / 12) * h
        lo, hi = int(hz * 2 ** (-80 / 1200) / step), int(hz * 2 ** (80 / 1200) / step) + 2
        if hi >= len(spec):
            break
        k = lo + int(np.argmax(spec[lo:hi]))
        a, b, c = np.log(spec[k - 1: k + 2] + 1e-12)
        k += 0.5 * (a - c) / (a - 2 * b + c - 1e-12)
        total += spec[int(k)] * 1200 * np.log2(k * step / hz)
        weight += spec[int(k)]
    return total / max(weight, 1e-12)


def measure(path, pitched, bar, sustained, crest=0.35):
    """Onset, loudness and pitch of one file. crest: share of the peak that counts as the
    attack, higher for shaken things, which swell before they land."""
    x, rate = soundfile.read(path, dtype="float32", always_2d=True)
    mono = x.mean(axis=1).astype(np.float64)
    env = _envelope(mono, rate, 3)
    if sustained:
        body = np.sort(env[: 1500])[::-1]
        level = np.median(body[: max(1, len(body) // 2)])
        beat = int(np.argmax(env > 0.5 * level))
        start = beat
        while start > 0 and env[start] > 0.02 * level and beat - start < 110:
            start -= 1
    else:
        peak = env[: 2500].max()
        beat = int(np.argmax(env > crest * peak))
        start = beat
        while start > 0 and env[start] > 0.03 * peak and beat - start < (25 if crest < 0.5 else 70):
            start -= 1
    onset = beat / 1000
    seg = signal.resample_poly(x[int(onset * rate):][: int(1.0 * rate)], 160, 147) if rate == 44100 else x[int(onset * rate):][: rate]
    power = (k_weight(seg) ** 2).mean(axis=1)
    if sustained:
        loud = power[int(0.05 * RATE):].mean() if len(power) > 0.1 * RATE else power.mean()
    else:  # loudest 120 ms
        n = min(len(power), int(0.12 * RATE))
        c = np.cumsum(np.concatenate([[0], power]))
        loud = ((c[n:] - c[:-n]) / n).max()
    out = {"start": start / 1000, "onset": onset, "level": float(10 * np.log10(loud + 1e-12)),
           "length": len(x) / rate, "stereo": x.shape[1] > 1}
    if pitched:
        out["raw"] = float(measure_pitch(mono, rate, onset, bar))
    return out


def analyse(lib, files, pitched, bar, sustained, crest=0.35):
    """Measurements for one folder, cached. Gives {file: {midi, cents, ...}}."""
    facts = [ANALYSIS_VERSION, lib, files, pitched, bar, sustained] + ([crest] if crest != 0.35 else [])
    key = hashlib.md5(json.dumps(facts).encode()).hexdigest()
    cache = CACHE / "analysis" / f"{key}.json"
    if cache.exists():
        return json.loads(cache.read_text())
    with concurrent.futures.ThreadPoolExecutor(8) as pool:
        paths = list(pool.map(lambda f: fetch(lib, f), files))
    out = {f: measure(p, pitched, bar, sustained, crest) for f, p in zip(files, paths)}
    if pitched:
        shifts = []
        for f, m in out.items():
            off = (m["raw"] - nominal(Path(f).stem)) / 12
            if abs(off - round(off)) < 0.08:
                shifts.append(round(off))
        shift = int(np.median(shifts)) if shifts else 0
        for f, p in zip(files, paths):
            m = out[f]
            m["midi"] = nominal(Path(f).stem) + 12 * shift
            gap = m["raw"] - m["midi"]
            m["octaves"] = shift
            # A clearly measured pitch that is not the named one: trust the ear, not the name.
            m["renamed"] = bool(0.7 < abs(gap) < 6)
            if m["renamed"]:
                m["midi"] = int(round(m["raw"]))
            x, rate = soundfile.read(p, dtype="float32", always_2d=True)
            m["cents"] = float(fine_tune(x.mean(axis=1), rate, m["onset"], m["midi"], bar))
            m["octave_ok"] = abs(m["raw"] - m["midi"]) < 0.9
    cache.parent.mkdir(parents=True, exist_ok=True)
    cache.write_text(json.dumps(out, indent=1))
    return out


# --- samples -------------------------------------------------------------------------


class Zone:
    """One recorded file with its measurements."""

    def __init__(self, lib, file, m):
        self.lib, self.file = lib, file
        self.midi, self.cents = m.get("midi", 60), m.get("cents", 0.0)
        self.start, self.onset, self.level = m["start"], m["onset"], m["level"]
        self.length = m["length"]
        self.layer = layer(Path(file).stem)

    def __repr__(self):
        return f"{name_of(self.midi)}{self.cents:+.0f}c L{self.layer} {self.file}"


@lru_cache(160)
def _tuned(lib, file, start, ratio_up, ratio_down, tone):
    x, rate = soundfile.read(fetch(lib, file), dtype="float32", always_2d=True, start=0)
    x = x[int(start * rate):]
    if x.shape[1] == 1:
        x = np.repeat(x, 2, axis=1)
    # Drop what is only noise at the end, to save time and memory.
    x = x[: rate * 7]
    hop = rate // 50
    power = (x[: len(x) // hop * hop] ** 2).sum(axis=1).reshape(-1, hop).mean(axis=1)
    loud = np.nonzero(power > power.max() * 10 ** -5.2)[0]
    x = x[: (int(loud[-1]) + 2) * hop] if len(loud) else x
    x = signal.resample_poly(x, ratio_up, ratio_down, axis=0).astype(np.float32)
    if tone:  # softer playing is darker
        b, a = signal.butter(1, [12000, 8500, 6000][tone - 1] / (RATE / 2))
        x = signal.lfilter(b, a, x, axis=0).astype(np.float32)
    return x


def tuned(zone, midi, cents=0.0, tone=0):
    """The zone at the given pitch and 48 kHz. Returns (audio, seconds until the onset)."""
    rate = soundfile.info(fetch(zone.lib, zone.file)).samplerate
    speed = 2 ** ((midi - zone.midi) / 12 + (cents - zone.cents) / 1200)
    want = RATE / rate / speed
    best = None
    for down in range(60, 400):
        up = round(want * down)
        err = abs(up / down / want - 1)
        if best is None or err < best[0]:
            best = (err, up, down)
        if err < 1e-4:
            break
    x = _tuned(zone.lib, zone.file, zone.start, best[1], best[2], tone)
    return x, (zone.onset - zone.start) / speed


def match(lib, patterns, skip=()):
    files = []
    for pattern in patterns:
        found = [f for f in listing(lib) if fnmatch.fnmatchcase(f, pattern)
                 and not any(fnmatch.fnmatchcase(f, s) for s in skip)
                 and f.lower().endswith((".wav", ".flac"))]
        if not found:
            raise RuntimeError(f"no samples match {lib}:{pattern}")
        files += found
    return files
