"""Turns a piece into audio: stems, room, bus, loudness, limiter."""

import numpy as np
from scipy import ndimage, signal

from .library import RATE, k_weight, tuned

PRE = 0.5  # seconds kept before beat 0, for early attacks

# Seat of each instrument: pan (-1 left to 1 right), send to the room in dB, low cut in Hz,
# and EQ as (kind, Hz, dB, Q). A track may override any of it.
DEFAULTS = {
    "ukulele": (-0.2, -13, 170, [("peak", 420, -1.5, 1.0), ("high", 6500, -1, 0.7)]),
    "strumstick": (0.35, -13, 130, []),
    "harp": (0.3, -10, 110, []),
    "bass": (0.0, -22, 38, [("peak", 750, 3, 0.8), ("low", 90, -1.5, 0.7)]),
    "pizz_low": (0.15, -12, 60, []),
    "pizz": (0.2, -11, 120, []),
    "pizz_high": (0.3, -11, 180, []),
    "fiddle_pizz": (0.3, -11, 180, []),
    "fiddle": (0.25, -10, 190, [("peak", 3000, -3, 1.0), ("high", 7000, -3, 0.7)]),
    "violins": (0.25, -9, 180, [("peak", 3000, -2.5, 0.9), ("high", 7000, -2, 0.7)]),
    "violas": (0.2, -9, 130, [("peak", 3000, -2, 0.9)]),
    "cellos": (0.1, -10, 80, [("peak", 300, -2, 0.9)]),
    "flute": (0.12, -9, 220, [("high", 7000, -1.5, 0.7)]),
    "piccolo": (0.2, -9, 400, [("peak", 3500, -3, 0.8), ("high", 7000, -3, 0.7)]),
    "clarinet": (-0.08, -10, 140, [("peak", 1500, -1, 1.0)]),
    "oboe": (0.15, -10, 220, [("peak", 3000, -2.5, 1.0)]),
    "bassoon": (-0.2, -11, 70, []),
    "recorder": (-0.1, -9, 300, [("peak", 3000, -2, 1.0)]),
    "ocarina": (0.1, -9, 400, []),
    "harmonica": (0.1, -11, 200, [("peak", 2800, -3, 0.9), ("high", 6000, -2, 0.7)]),
    "harmonica_accent": (0.1, -11, 200, [("peak", 2800, -3, 0.9), ("high", 6000, -2, 0.7)]),
    "trumpet": (0.2, -10, 180, [("peak", 3000, -3, 0.9)]),
    "trumpet_mute": (0.2, -10, 250, [("peak", 3200, -4, 0.8)]),
    "horn": (-0.2, -8, 90, []),
    "marimba": (0.3, -11, 110, []),
    "xylophone": (0.35, -11, 350, [("high", 5000, -3, 0.7)]),
    "balafon": (0.35, -11, 150, []),
    "vibraphone": (-0.3, -11, 160, []),
    "glockenspiel": (0.4, -9, 600, [("high", 6000, -4, 0.7)]),
    "chimes": (-0.2, -9, 220, []),
    "kalimba": (-0.25, -10, 150, []),
    "shaker": (0.45, -16, 500, [("high", 8000, -3, 0.7)]),
    "shaker_low": (-0.45, -16, 400, []),
    "cabasa": (-0.45, -16, 500, [("high", 8000, -3, 0.7)]),
    "clap": (0.0, -10, 250, [("peak", 2500, -2, 0.8)]),
    "cajon": (0.0, -15, 45, []),
    "tambourine": (-0.4, -14, 700, [("high", 8000, -4, 0.7)]),
    "woodblock": (-0.35, -11, 300, []),
    "claves": (0.35, -11, 400, []),
    "triangle": (0.5, -10, 800, [("high", 7000, -4, 0.7)]),
    "finger_cymbals": (0.4, -9, 800, [("high", 7000, -4, 0.7)]),
    "cymbal": (-0.2, -11, 300, [("high", 7000, -3, 0.7)]),
    "hat": (0.3, -16, 500, [("high", 8000, -3, 0.7)]),
    "sleigh": (0.3, -12, 900, [("high", 8000, -3, 0.7)]),
    "guiro": (0.4, -13, 400, []),
    "cowbell": (0.35, -12, 350, []),
    "vibraslap": (-0.4, -10, 400, []),
    "bell_tree": (0.3, -8, 900, [("high", 7000, -4, 0.7)]),
    "congas": (-0.3, -13, 90, []),
    "bongos": (0.3, -13, 130, []),
    "frame_drum": (-0.1, -12, 55, []),
    "snare": (0.05, -13, 150, [("high", 7000, -2, 0.7)]),
    "kick": (0.0, -20, 38, [("peak", 300, -3, 1.0)]),
    "uke_body": (-0.3, -14, 120, []),
}


def biquad(kind, hz, db, q):
    """One EQ band as a second order section (RBJ cookbook)."""
    a = 10 ** (db / 40)
    w = 2 * np.pi * hz / RATE
    alpha, c = np.sin(w) / (2 * q), np.cos(w)
    if kind == "peak":
        b0, b1, b2 = 1 + alpha * a, -2 * c, 1 - alpha * a
        a0, a1, a2 = 1 + alpha / a, -2 * c, 1 - alpha / a
    else:
        s = 1 if kind == "low" else -1
        r = 2 * np.sqrt(a) * alpha
        b0 = a * ((a + 1) - s * (a - 1) * c + r)
        b1 = s * 2 * a * ((a - 1) - s * (a + 1) * c)
        b2 = a * ((a + 1) - s * (a - 1) * c - r)
        a0 = (a + 1) + s * (a - 1) * c + r
        a1 = -s * 2 * ((a - 1) + s * (a + 1) * c)
        a2 = (a + 1) + s * (a - 1) * c - r
    return np.array([[b0 / a0, b1 / a0, b2 / a0, 1, a1 / a0, a2 / a0]])


def equalise(x, low_cut, bands):
    sos = [signal.butter(2, low_cut, "high", fs=RATE, output="sos")]
    sos += [biquad(*band) for band in bands]
    return signal.sosfilt(np.vstack(sos), x, axis=0).astype(np.float32)


def room(size=1.0, seed=52):
    """A small wooden room, made here: a few early reflections, then a short noise tail
    whose highs die first. The seed is one whose left and right are equally loud in every band."""
    rng = np.random.default_rng(seed)
    n = int(1.3 * size * RATE)
    t = np.arange(n) / RATE
    out = np.zeros((n, 2))
    for ch in range(2):
        for low, high, decay, gain in [(150, 500, 0.62, 0.8), (500, 1500, 0.66, 1.0), (1500, 4000, 0.5, 0.75), (4000, 9000, 0.3, 0.4)]:
            noise = signal.sosfilt(signal.butter(2, [low, high], "band", fs=RATE, output="sos"), rng.normal(size=n))
            noise /= np.sqrt(np.mean(noise**2))
            out[:, ch] += gain * noise * 10 ** (-3 * t / (decay * size)) * np.minimum(1, t / 0.02)
        for _ in range(9):
            at = rng.uniform(0.006, 0.045) * size
            out[int(at * RATE), ch] += rng.choice([-1, 1]) * 9 * np.exp(-at * 35)
    out = signal.sosfilt(signal.butter(1, 7000, fs=RATE, output="sos"), out, axis=0)
    out = np.vstack([np.zeros((int(0.011 * RATE), 2)), out])
    return (out / np.sqrt((out**2).sum(axis=0))).astype(np.float32)


def _hold(x, need, sustained):
    """Makes a held sound at least `need` samples long by crossfading its middle on itself."""
    while len(x) < need and sustained and len(x) > RATE:
        a, b = int(len(x) * 0.4), int(len(x) * 0.8)
        f = min(int(0.15 * RATE), (b - a) // 3)
        w = np.sqrt(np.linspace(0, 1, f, dtype=np.float32))[:, None]
        joint = x[b - f: b] * w[::-1] + x[a - f: a] * w
        x = np.concatenate([x[: b - f], joint, x[a:]])
    return x


def render_track(piece, track, tail):
    """The dry stem of a track; time 0 lies PRE seconds in."""
    total = piece.seconds(piece.total_beats)
    out = np.zeros((int((PRE + total + tail) * RATE), 2), np.float32)
    inst = track.instrument
    for e, start, end, vel in piece.performance(track):
        gain = 10 ** ((22 * (vel - 0.7)) / 20)
        tone = max(0, min(3, int((0.75 - vel) / 0.14)))
        if inst.pitched:
            art = "sus"
            if inst.short and "stac" in inst.arts and e.art != "sus" and not (e.slur_in or e.slur_out):
                if e.art == "stac" or end - start < inst.short:
                    if min(abs(z.midi - e.pitch) for z in inst.zones("stac")) <= 4:
                        art = "stac"
            zone = inst.pick(e.pitch, vel, art)
            x, lead = tuned(zone, e.pitch, tone=tone)
        else:
            art = "hit"
            zone = inst.pick(e.pitch, vel)
            x, lead = tuned(zone, zone.midi, tone=max(0, tone - 1))
        gain *= 10 ** ((-20 - zone.level) / 20)
        held = inst.sustained and art == "sus"
        length = end - start
        if held:
            if e.art == "stac":
                length = min(length * 0.55, 0.3)
            elif not e.slur_out:
                length *= 0.9 if length < 1 else 0.95
        fade_in = 0.002
        if e.slur_in and held:  # legato: skip the attack, cross with the note before
            skip = lead + 0.05
            x, lead, fade_in = x[int(skip * RATE):], 0.022, 0.045
        ring = inst.ring
        if e.slur_out and held:
            length, ring = length + 0.025, 0.05
        at = int(round((PRE + start - lead) * RATE))
        if ring is None or art == "stac":
            n = len(x)
            y = x[:n].copy()
        else:
            n = int((lead + length + ring) * RATE)
            y = _hold(x, n, held)[:n].copy()
            r = min(int(ring * RATE), len(y))
            if len(y) == n and r:
                y[-r:] *= (0.5 + 0.5 * np.cos(np.linspace(0, np.pi, r, dtype=np.float32)))[:, None]
        f = min(int(fade_in * RATE), len(y))
        y[:f] *= np.sin(np.linspace(0, np.pi / 2, f, dtype=np.float32))[:, None]
        if held and not e.slur_in and length > 0.5:  # held notes breathe a little
            bow = np.interp(np.arange(len(y)), [0, len(y) * 0.45, len(y)], [0.92, 1.06, 0.86]).astype(np.float32)
            y *= bow[:, None]
        if at < 0:
            y, at = y[-at:], 0
        y = y[: len(out) - at]
        out[at: at + len(y)] += gain * y
    return out


def process(track, x):
    """EQ, warmth, width and pan. Returns the stem and its send level."""
    pan, send, low_cut, eq = DEFAULTS[track.instrument.name]
    pan = track.pan if track.pan is not None else pan
    send = track.send if track.send is not None else send
    x = equalise(x, track.low_cut or low_cut, eq if track.eq is None else eq + track.eq)
    if track.drive:  # gentle overtones, so that small speakers show the low notes
        k = track.drive * 4
        up = signal.resample_poly(x, 2, 1, axis=0)
        x = signal.resample_poly(np.tanh(k * up + 0.15) / k, 1, 2, axis=0).astype(np.float32)
        x -= x.mean(axis=0)
    # Recordings lean to one side; centre them before giving them a seat.
    power = (x**2).mean(axis=0) + 1e-12
    x = x * (power.mean() / power) ** 0.5
    mid, side = x.mean(axis=1), (x[:, 0] - x[:, 1]) / 2 * track.width
    left, right = mid + side, mid - side
    angle = (pan + 1) * np.pi / 4
    return np.stack([left * np.cos(angle), right * np.sin(angle)], axis=1).astype(np.float32), 10 ** (send / 20)


def fold(x, length):
    """Wraps what lies outside the loop back into it."""
    pre = int(PRE * RATE)
    out = np.zeros((length, 2), np.float32)
    out[-pre:] += x[:pre]
    body = x[pre:]
    for at in range(0, len(body), length):
        part = body[at: at + length]
        out[: len(part)] += part
    return out


def loudness(x):
    """Integrated loudness in LUFS (BS.1770, gated)."""
    p = (k_weight(x) ** 2).sum(axis=1)
    c = np.concatenate([[0], np.cumsum(p, dtype=np.float64)])
    n, hop = int(0.4 * RATE), int(0.1 * RATE)
    if len(p) <= n:
        return -0.691 + 10 * np.log10(p.mean() + 1e-12)
    starts = np.arange(0, len(p) - n, hop)
    blocks = (c[starts + n] - c[starts]) / n
    blocks = blocks[blocks > 10 ** ((-70 + 0.691) / 10)]
    gate = blocks.mean() * 0.1
    return -0.691 + 10 * np.log10(blocks[blocks > gate].mean())


def true_peak(x):
    up = signal.resample_poly(np.pad(x, ((64, 64), (0, 0)), mode="wrap"), 4, 1, axis=0)
    return np.abs(up).max(axis=1)[256: 256 + 4 * len(x)].reshape(-1, 4).max(axis=1)


def compress(x, threshold, ratio=1.7, attack=0.02, release=0.18):
    """Light glue. Runs round the loop twice, so that its end leads into its start."""
    hop = 48
    n = len(x) // hop
    power = (k_weight(x)[: n * hop] ** 2).sum(axis=1).reshape(n, hop).mean(axis=1)
    level = -0.691 + 10 * np.log10(power + 1e-12)
    want = np.minimum(0, -(level - threshold) * (1 - 1 / ratio))
    up, down = np.exp(-hop / RATE / attack), np.exp(-hop / RATE / release)
    gain, g = np.zeros(n), 0.0
    for _ in range(2):
        for i in range(n):
            k = up if want[i] < g else down
            g = want[i] + (g - want[i]) * k
            gain[i] = g
    curve = np.interp(np.arange(len(x)), np.arange(n) * hop + hop / 2, gain, period=len(x))
    return x * (10 ** (curve / 20)).astype(np.float32)[:, None], float(gain.min())


def limit(x, ceiling_db, wrap=True):
    """True-peak limiter with 4 ms look-ahead."""
    peak = true_peak(x)
    need = np.minimum(1, 10 ** (ceiling_db / 20) / np.maximum(peak, 1e-9))
    mode = "wrap" if wrap else "nearest"
    n = int(0.004 * RATE)
    gain = ndimage.minimum_filter1d(need, 2 * n + 1, mode=mode)
    for size in (n, n // 2):
        gain = ndimage.uniform_filter1d(gain, size, mode=mode)
    return (x * gain[:, None]).astype(np.float32), float(20 * np.log10(gain.min()))


def bus(x, target, ceiling=-2.1, tilt=0.0, wrap=True):
    """EQ, glue, loudness and limiter for a whole mix."""
    pad = np.concatenate([x[-RATE:], x]) if wrap else x
    eq = [("low", 110, -1.0, 0.7), ("peak", 3300, tilt, 0.6), ("high", 8000, tilt, 0.7)]
    y = equalise(pad, 34, eq)[len(pad) - len(x):]
    y = y * 10 ** ((target - loudness(y)) / 20)
    y, glue = compress(y, target + 1)
    limited = 0.0
    for _ in range(3):
        y = y * 10 ** ((target - loudness(y)) / 20)
        y, cut = limit(y, ceiling, wrap)
        limited = min(limited, cut)
    return y, {"glue": round(glue, 1), "limit": round(limited, 1)}


def render(piece, log=None):
    """The mix and, if the piece has one, its stretch layer. Both loop exactly."""
    seconds = piece.seconds(piece.total_beats)
    tail = 4.0 if piece.loop else 3.5
    length = int(round(seconds * RATE)) if piece.loop else int((piece.length + PRE) * RATE)
    impulse = room(piece.room)
    dry = {False: np.zeros((length, 2), np.float32), True: np.zeros((length, 2), np.float32)}
    wet = {k: np.zeros_like(v) for k, v in dry.items()}
    levels = {}
    for track in piece.tracks.values():
        if not track.events:
            continue
        stem, send = process(track, render_track(piece, track, tail))
        # Levels are set by measured loudness, so that a score can state its balance directly.
        stem *= 10 ** ((piece.lufs + track.level - loudness(stem[: max(length, RATE)])) / 20)
        stem = fold(stem, length) if piece.loop else np.pad(stem, ((0, max(0, length - len(stem))), (0, 0)))[:length]
        dry[track.stretch] += stem
        wet[track.stretch] += stem * send
        levels[track.name] = loudness(stem)
    out = {}
    for layer in dry:
        if not np.any(dry[layer]):
            continue
        if piece.loop:
            laps = np.concatenate([wet[layer][-len(impulse):], wet[layer]])
            echo = signal.oaconvolve(laps, impulse, axes=0)[len(impulse): len(impulse) + length]
        else:
            echo = signal.oaconvolve(wet[layer], impulse, axes=0)[:length]
        out[layer] = dry[layer] + echo.astype(np.float32)
    raw = loudness(out[False])
    if log is not None:
        log["stems"] = {n: float(v - raw) for n, v in levels.items()}
    if not piece.loop:
        x = out[False]
        f = int(0.35 * RATE)
        x[-f:] *= (np.cos(np.linspace(0, np.pi / 2, f, dtype=np.float32)) ** 2)[:, None]
        x = x[int(PRE * RATE) - int(0.03 * RATE):]  # 30 ms for early attacks
        mix, info = bus(x, piece.lufs, tilt=piece.tilt, wrap=False)
        if log is not None:
            log.update(info)
        return mix, None
    mix, info = bus(out[False], piece.lufs, tilt=piece.tilt)
    extra = None
    if True in out:
        # The layer keeps its written balance to the band; it is only held back if the sum
        # gets louder or higher than the mix rules allow.
        extra = out[True] * 10 ** ((piece.lufs - raw) / 20)
        extra, _ = compress(extra, loudness(extra) + 2)
        extra, _ = limit(extra, -6.0)
        while True:
            both = mix + extra
            loud, peak = loudness(both), 20 * np.log10(true_peak(both).max())
            if loud <= -15.7 and peak <= -1.7:
                break
            extra *= 10 ** (-0.3 / 20)
        info["with_stretch"] = round(loud, 2)
    if log is not None:
        log.update(info)
    return mix, extra
