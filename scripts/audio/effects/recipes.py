"""One recipe per effect. Each returns a list of variants, dry of level: render.py sets it.

Pitches are MIDI numbers. Tuned effects use the C major pentatonic (C D E G A); those that
sound over any race piece use only D and A, which fit C, G, D, F and A major alike.
"""

import numpy as np
from dsp import (
    SR, bell, curve, decay, fade, highpass, lowpass, mix, n, norm, note, phrase, room, shift, take,
    tuning, warp,
)  # fmt: skip

C4, D4, E4, G4, A4 = 60, 62, 64, 67, 69
C5, D5, E5, G5, A5 = 72, 74, 76, 79, 81
C6, D6, E6, G6, A6, C7, D7 = 84, 86, 88, 91, 93, 96, 98

RECIPES = {}


def effect(group, trim=0.0):
    """Register a recipe: its loudness group and an offset in dB within it."""

    def add(fn):
        RECIPES[fn.__name__.replace("_", "-")] = (fn, group, trim)
        return fn

    return add


# ---- instruments

MARIMBA = [(65, "F3"), (72, "C4"), (79, "G4"), (83, "B4"), (89, "F5")]
XYLO = [(67, "G3"), (72, "C4"), (79, "G4"), (84, "C5"), (91, "G5"), (96, "C6")]
GLOCK = [(79, "medium_G4_01"), (84, "medium_C5_01"), (91, "medium_G5_01"), (96, "medium_C6_01")]
HARP = [(65, "F4"), (69, "A4"), (72, "C5"), (76, "E5"), (79, "G5"), (83, "B5"), (86, "D6"), (93, "A6")]  # fmt: skip
KALIMBA = [(67, "G3_k6"), (75, "D#4_k20"), (77, "F4_k21")]


def near(table, to):
    return min(table, key=lambda row: abs(row[0] - to))[1]


def marimba(to, ring=0.5, hard="med"):
    x = note(f"marimba/Marimba_hit_Outrigger_{near(MARIMBA, to)}_{hard}_01", to, bar=True, level=-24)
    return fade(decay(x[: n(ring * 1.3)], ring), 0, 0.03)


def xylo(to, ring=0.3, touch="pp"):
    x = note(f"xylo/Xylo_Medium_{near(XYLO, to)}_{touch}_01_far", to, bar=True, level=-24)
    return fade(decay(x[: n(ring * 1.3)], ring), 0, 0.03)


def glock(to, ring=1.0):
    x = note(f"glock/glock_{near(GLOCK, to)}", to, bar=True, level=-24)
    return fade(lowpass(decay(x[: n(ring * 1.3)], ring), 7000), 0, 0.05)


def harp(to, ring=1.2):
    x = note(f"harp/KSHarp_{near(HARP, to)}_mf1", to, level=-22)
    return fade(decay(x[: n(ring * 1.3)], ring), 0, 0.05)


def kalimba(to, ring=0.9):
    ref = f"kalimba/MBira3_pluck_Main_{near(KALIMBA, to)}_50_100_rr2"
    x = note(ref, to, bar=True, level=-14)
    return fade(decay(lowpass(x[: n(ring * 1.3)], 6000), ring), 0, 0.05)


def block(semitones=0.0, ring=0.09, name="wood_click_mp"):
    """Woodblock, damped."""
    return decay(shift(take(f"woodblock/{name}", 0.2, level=-24), semitones), ring)


def bloop(start, end, length, level=1.0):
    """The falling-then-rising sine of an air bubble closing under water."""
    size = n(length)
    t = np.linspace(0, 1, size)
    hz = start * (end / start) ** (t**1.5)
    y = np.sin(2 * np.pi * np.cumsum(hz) / SR) * np.exp(-4.5 * t) * level
    return fade(y, 0.004, 0.02)


def arc(x, points, q=1.6):
    """Move a resonant band through noise: (seconds, Hz) points. Gives air a pitch arc."""
    hz = np.exp(curve([(t, np.log(f)) for t, f in points], len(x)))
    low = band = 0.0
    out = np.empty(len(x))
    g = np.tan(np.pi * hz / SR)
    k = 1 / q
    for i, v in enumerate(x):
        a = 1 / (1 + g[i] * (g[i] + k))
        high = (v - low - (g[i] + k) * band) * a
        mid = band + g[i] * high
        band = mid + g[i] * high
        flat = low + g[i] * mid
        low = flat + g[i] * mid
        out[i] = mid * k
    return out


def scatter(rng, sounds, count, start, end, gains=(-9, 0), pitches=(-2, 2), ease=1.0):
    """Many small hits spread over a time span, each a little different."""
    layers = []
    for at in np.sort(start + (end - start) * rng.random(count) ** ease):
        x = sounds[rng.integers(len(sounds))]
        layers.append((shift(x, rng.uniform(*pitches)), at, rng.uniform(*gains)))
    return mix(*layers)


# ---- interface: short, soft, wooden


@effect("interface", -2.5)
def tap(rng):
    return [
        mix((lowpass(marimba(to, 0.13, "soft"), 2200), 0, 0), (lowpass(block(by, 0.05), 2400), 0, -15))
        for to, by in ((G4, -8), (A4, -7), (E4, -9))
    ]


@effect("interface", -1.5)
def back(rng):
    return [mix((marimba(A4, 0.09, "soft"), 0, -2), (marimba(E4, 0.12, "soft"), 0.05, 0), (block(-9, 0.04), 0, -16))]


@effect("interface", -0.5)
def open(rng):
    page = lowpass(take("rpg/cloth", 0.13), 3000)
    return [
        mix(
            (marimba(E4, 0.08, "soft"), 0, -3), (marimba(A4, 0.12, "soft"), 0.045, 0), (page, 0, -17),
            (block(-7, 0.04), 0, -16),
        )
    ]  # fmt: skip


@effect("interface")
def toggle_on(rng):
    return [mix((block(-7, 0.05), 0, -9), (marimba(D5, 0.07), 0, -3), (marimba(A5, 0.12), 0.055, 0))]


@effect("interface")
def toggle_off(rng):
    return [mix((block(-10, 0.05), 0, -9), (marimba(A5, 0.07), 0, -4), (marimba(D5, 0.12), 0.055, 0))]


@effect("interface")
def denied(rng):
    # A gentle shake of the head: the same dull block twice, the second a step lower.
    def dull(to):
        return mix((lowpass(marimba(to, 0.12), 1500), 0, 0), (lowpass(block(-12, 0.06), 1400), 0, -9))

    return [mix((dull(E4), 0, 0), (dull(D4), 0.1, -1))]


@effect("interface")
def select(rng):
    return [mix((marimba(C5, 0.16), 0, 0), (marimba(G5, 0.14), 0.012, -5), (block(-4, 0.05), 0, -14))]


def _coins(names, gap, gain=0.0):
    layers = []
    for i, name in enumerate(names):
        x = take(f"rpg/{name}", 0.3, level=-20)
        x = bell(lowpass(highpass(x, 700), 5500), 3600, -9)
        layers.append((shift(x, -3 - i), i * gap, gain - 2 * i))
    return mix(*layers)


@effect("interface", 2.0)
def coins(rng):
    return [
        mix(
            (_coins(["coin3", "coin", "coin3"], 0.07), 0, -10),
            (glock(E6, 0.4), 0, -7), (glock(G6, 0.4), 0.07, -8), (glock(C7, 0.5), 0.14, -10),
            (xylo(E5, 0.15), 0, -2), (xylo(G5, 0.15), 0.07, -3), (xylo(C6, 0.25), 0.14, -3),
        )
    ]  # fmt: skip


@effect("interface", 3.0)
def buy(rng):
    return [
        mix(
            (norm(lowpass(take("sfx1/wooden_01", 0.2), 3000)), 0, -8), (block(-5, 0.07), 0, -8),
            (marimba(G4, 0.25), 0, -3), (marimba(C5, 0.3), 0.09, -1), (marimba(G5, 0.45), 0.18, 0),
            (_coins(["coin3", "coin"], 0.08), 0.18, -13), (glock(G6, 0.5), 0.18, -13),
        )
    ]  # fmt: skip


@effect("interface", 1.5)
def equip(rng):
    cloth = lowpass(take("rpg/cloth", 0.22), 4000)
    return [
        mix(
            (cloth, 0, -7), (block(-6, 0.06), 0.11, -5), (marimba(D5, 0.14), 0.11, -2),
            (marimba(G5, 0.28), 0.17, -1),
        )
    ]  # fmt: skip


@effect("interface", 4.0)
def upgrade(rng):
    layers = [(marimba(p, 0.35), i * 0.07, i - 4) for i, p in enumerate((C5, E5, G5, C6))]
    layers += [(xylo(p, 0.12), i * 0.07, i - 15) for i, p in enumerate((C5, E5, G5, C6))]
    layers += [(glock(C6, 0.9), 0.21, -8), (glock(G6, 0.7), 0.28, -12)]
    layers += [(take("shaker/Mid_ShakerDouble_Down_rr1", 0.2), 0.21, -20)]
    return [room(mix(*layers), -20)]


# ---- countdown and race events


@effect("play", -1.0)
def count(rng):
    knock = lowpass(take("cajon/Cajon_hit1_f_rr1", 0.18), 3500)
    return [
        room(
            mix(
                (marimba(A4, 0.32), 0, 0), (marimba(A5, 0.22), 0, -7),
                (block(-3, 0.1, "wood_click_f_rr1"), 0, -6), (knock, 0, -10),
            )
        )
    ]  # fmt: skip


@effect("event")
def go(rng):
    layers = [(marimba(p, 1.6), i * 0.006, g) for i, (p, g) in enumerate(((D5, -1), (A5, -2), (D6, -3)))]
    layers += [(xylo(D6, 0.8), 0.012, -9), (glock(A6, 1.3), 0.015, -15)]
    layers += [(harp(p, 1.6), i * 0.012, -9) for i, p in enumerate((D4, A4, D5))]
    layers += [(take("claps/Clap_rr2", 0.25), 0, -11), (take("cajon/Cajon_hit1_f_rr2", 0.2), 0, -8)]
    layers += [(lowpass(take("tamb/Tamb1_Hit_v2_rr1_Mid", 0.4), 8000), 0, -18)]
    return [room(mix(*layers), -17, 0.35)]


@effect("event")
def splash(rng):
    out = []
    for main, second, high, low, by in (
        ("splash_08", "splash_13", 620, 260, -2), ("splash_13", "splash_15", 500, 330, -4),
    ):  # fmt: skip
        spray = shift(take(f"water/{main}", 0.65, level=-18), by)
        spray = bell(lowpass(spray, 6500), 3600, -5)
        drops = lowpass(take(f"water/{second}", 0.45), 5000)
        bubbles = take("rpg/bubble" if high > 550 else "water/bubble_01", 0.45)
        plunge = take("water/splash_10", 0.2)
        out.append(
            mix(
                (spray, 0, 0), (drops, 0.09, -9), (plunge, 0, -5), (bloop(high, low, 0.2), 0.004, -8),
                (bloop(low, low * 1.9, 0.12), 0.17, -14), (bubbles, 0.2, -10),
            )
        )
    return out


def _air(length, seed):
    """Recorded air, evened out so that only the recipe shapes it."""
    x = take("sfx2/sfx100v2_air_01", at=0.12 + 0.35 * seed)[: n(length)]
    return lowpass(lowpass(highpass(x, 250), 700, 1), 5000)


@effect("event", -1.0)
def whoosh(rng):
    out = []
    for seed, top, length in ((0, 1900, 0.62), (1, 1450, 0.72)):
        air = _air(length, seed)
        path = [(0, 380), (length * 0.42, top), (length, 460)]
        body = arc(arc(air, path, 2.2), path, 1.4)
        ghost = arc(air, [(t, 1.5 * hz) for t, hz in path], 1.2)
        shape = curve([(0, 0.3), (length * 0.36, 1), (length * 0.55, 0.7), (length, 0)], n(length))
        y = mix((norm(body), 0, 0), (norm(ghost), 0, -12))[: n(length)]
        swing = shift(take("swishes/swish-9"), 5 + 2 * seed)
        out.append(mix((y * shape[: len(y)], 0, 0), (highpass(swing, 200), 0, -9)))
    return out


@effect("play")
def whoosh_end(rng):
    length = 0.42
    air = _air(length, 2)
    path = [(0, 1600), (length, 330)]
    y = norm(arc(arc(air, path, 2.0), path)) * curve([(0, 1), (0.1, 0.8), (length, 0)], n(length))
    return [mix((y, 0, 0), (marimba(A4, 0.2, "soft"), 0.2, -9), (marimba(D4, 0.25, "soft"), 0.27, -9))]


@effect("event")
def cheer(rng):
    hands = [take(f"claps/SoloClap_vl{i}", 0.12) for i in (1, 2, 3, 4)]
    hands += [take(f"claps/Clap_rr{i}", 0.14) for i in (1, 3, 5)]
    hands = [bell(lowpass(x, 6000), 2800, -3) for x in hands]
    shakes = [take(f"shaker/Mid_ShakerDouble_Down_rr{i}", 0.2) for i in (1, 2)]
    bells = [lowpass(take(f"sleigh/Sleighbells_Hit_rr{i}_Mid", 0.5), 7500) for i in (1, 2)]
    crowd = bell(lowpass(take("applause/applause-clapping-church-crowd-immersive", at=6.0)[: n(1.6)], 5000), 3000, -4)
    out = []
    for tune, length in (((D5, A5, D6), 1.25), ((A4, D5, A5), 1.4)):
        shape = curve([(0, 0.6), (0.3, 1), (length * 0.6, 0.7), (length, 0)], n(length))
        many = scatter(rng, hands, 34, 0, length * 0.85, ease=1.25)
        first = mix(*[(hands[i], 0.004 * i, -3) for i in range(4)])
        body = mix((many, 0, 0), (first, 0, 0), (fade(crowd[: n(length)], 0.01, 0.3), 0, -6))
        body = norm(body[: n(length)] * shape[: len(body[: n(length)])])
        layers = [(body, 0, 0)]
        layers += [(shakes[i % 2], 0.11 * i, -17) for i in range(8)]
        layers += [(bells[i % 2], 0.22 * i, -16) for i in range(4)]
        layers += [(marimba(p, 0.3), 0.11 * i, -8) for i, p in enumerate(tune)]
        layers += [(glock(tune[-1] + 12, 0.6), 0.22, -18)]
        out.append(room(mix(*layers), -20))
    return out


@effect("play")
def quirk_good(rng):
    return [
        room(
            mix(
                (kalimba(G4, 0.3), 0, -3), (kalimba(A4, 0.3), 0.075, -3), (kalimba(D5, 0.5), 0.15, 0),
                (xylo(D6, 0.2), 0.15, -9), (xylo(A5, 0.15), 0.29, -8), (xylo(D6, 0.3), 0.365, -5),
                (glock(D6, 0.6), 0.365, -12), (block(-2, 0.06), 0, -13),
            ),
            -20,
        )
    ]  # fmt: skip


def _spring(length, bend, wobble, ref="sfx1/spring_05"):
    """A plucked spring whose pitch bends and wobbles, funny rather than metallic."""
    x = take(ref, level=-24)
    size = n(length)
    t = np.arange(size) / SR
    rate, depth, fall = wobble
    path = curve(bend, size) + depth * np.exp(-fall * t) * np.sin(2 * np.pi * rate * t)
    return fade(lowpass(warp(x, path), 3500), 0.001, 0.08)


@effect("play", -1.0)
def quirk_silly(rng):
    spring = _spring(0.42, [(0, 7), (0.42, -5)], (9, 1.8, 2))
    return [
        room(
            mix(
                (spring, 0, 0), (block(-1, 0.09), 0, -9), (block(-6, 0.1), 0.3, -6),
                (marimba(E4, 0.16), 0.3, -4), (block(-11, 0.12), 0.42, -4), (marimba(C4, 0.25), 0.42, -2),
            ),
            -20,
        )
    ]  # fmt: skip


@effect("play")
def swap(rng):
    # A high five in the relay: a slap, and two notes that trade places.
    hand = lowpass(take("claps/SoloClap_vl3", 0.12), 6000)
    swish = highpass(shift(take("swishes/swish-4"), 7), 200)
    return [
        room(
            mix(
                (marimba(D5, 0.16), 0, -3), (marimba(A5, 0.2), 0.07, -2), (hand, 0.13, -4), (swish, 0.0, -9),
                (marimba(A5, 0.14), 0.19, -4), (marimba(D5, 0.2), 0.19, -3), (marimba(D6, 0.4), 0.27, -1),
            ),
            -20,
        )
    ]  # fmt: skip


@effect("event", -1.5)
def lead(rng):
    run = ((A4, 0), (D5, 0.075), (A5, 0.15), (D6, 0.27))
    layers = [(marimba(p, 0.4), at, -3 + i) for i, (p, at) in enumerate(run)]
    layers += [(xylo(p, 0.15), at, -14) for p, at in run]
    layers += [(glock(D6, 0.9), 0.27, -9), (glock(A6, 0.7), 0.285, -14)]
    layers += [(take("tamb/Tamb1_Hit_v1_rr1_Mid", 0.3), 0.27, -21)]
    return [room(mix(*layers), -18, 0.35)]


@effect("play")
def boing(rng):
    first = _spring(0.62, [(0, -5), (0.14, 3), (0.62, 7)], (11, 1.8, 4))
    second = _spring(0.7, [(0, 9), (0.18, -1), (0.7, 3)], (8, 2.4, 3))
    ruler = lowpass(take("sfx1/spring_01", 0.6), 2200)
    return [
        mix((first, 0, 0), (ruler, 0, -10), (block(-8, 0.07), 0, -10)),
        mix((second, 0, 0), (shift(ruler, 3), 0, -12), (marimba(D4, 0.12), 0, -8)),
    ]


@effect("play")
def magnet(rng):
    # Things rush in: backwards bars that climb, then a small wooden catch.
    layers = [(block(-3, 0.05), 0, -9), (marimba(D4, 0.12), 0, -8)]
    for i, p in enumerate((D4, G4, A4, D5, A5)):
        back = fade(marimba(p, 0.3)[: n(0.16)][::-1], 0.05, 0.004)
        layers.append((back, 0.01 + 0.062 * i, -7 + 1.5 * i))
    air = _air(0.36, 1)
    pull = norm(arc(air, [(0, 350), (0.36, 1900)])) * curve([(0, 0.05), (0.33, 1), (0.36, 0)], n(0.36))
    layers += [(pull, 0.03, -10), (block(0, 0.08), 0.415, -3), (marimba(D6, 0.25), 0.415, -3)]
    return [room(mix(*layers), -20)]


@effect("event")
def golden(rng):
    run = (C5, E5, G5, C6, E6)
    layers = [(marimba(p, 1.1), 0.055 * i, -5 + i) for i, p in enumerate(run)]
    layers += [(harp(p, 1.8), 0.055 * i, -9) for i, p in enumerate(run)]
    layers += [(glock(C6, 1.2), 0.165, -9), (glock(E6, 1.2), 0.22, -9), (glock(G6, 1.1), 0.33, -10)]
    layers += [(glock(C7, 1.0), 0.44, -12)]
    layers += [(_shimmer("marktree/windchimes_fastAsc1", 1.3), 0.1, -15)]
    return [room(mix(*layers), -16, 0.5)]


def _shimmer(ref, length):
    x = take(ref, level=-24)[: n(length)]
    return fade(norm(bell(lowpass(x, 8000), 3800, -4)), 0.01, length * 0.6)


@effect("interface", 1.0)
def acorn(rng):
    # Re-pitched up to 30 semitones in the game: one bar, nothing noisy around it.
    return [fade(decay(note("marimba/Marimba_hit_Outrigger_C4_med_01", C5, bar=True, level=-24)[: n(0.95)], 1.1), 0, 0.3)]


def _star(notes, top, ring, extra=()):
    layers = [(marimba(p, ring), 0.004 * i, -2 * i) for i, p in enumerate(notes)]
    layers += [(glock(top, ring * 1.6), 0, -8), (harp(notes[0], ring * 1.5), 0, -7), (block(-2, 0.06), 0, -15)]
    return [room(mix(*layers, *extra), -17, 0.4)]


@effect("event", -1.5)
def star_1(rng):
    return _star((E5, G4), E6, 0.8)


@effect("event", -1.0)
def star_2(rng):
    return _star((G5, C5), G6, 1.1)


@effect("event")
def star_3(rng):
    chord = [(harp(p, 2.0), 0.02 * i, -8) for i, p in enumerate((C4, G4, C5, E5, G5))]
    chord += [(glock(G6, 1.1), 0.09, -13), (glock(C7, 1.2), 0.18, -13)]
    chord += [(_shimmer("belltree/BellTree_Stroke_6_Mid", 1.1), 0.05, -17)]
    return _star((C6, G5, E5, C5), C7, 1.6, chord)


# ---- movement: quiet, dry, natural


@effect("movement")
def step_soft(rng):
    out = []
    for name, by in (("SandL1", -3), ("SandR1", -1), ("SandL2", -4), ("SandR3", 0)):
        x = decay(shift(take(f"steps/Fantozzi-{name}", 0.17, level=-20), by), 0.22)
        paw = lowpass(take("frame/HDrumS_HitMuted_v3_rr2_Sum", 0.1), 700)
        out.append(mix((bell(lowpass(x, 4200), 3000, -3), 0, 0), (shift(paw, 3 + by), 0, -9)))
    return out


@effect("movement")
def step_hard(rng):
    out = []
    for name, by in (("StoneL1", -2), ("StoneR1", 0), ("StoneL3", -3), ("StoneR3", 1)):
        x = decay(highpass(shift(take(f"steps/Fantozzi-{name}", 0.13, level=-20), by), 280), 0.15)
        out.append(mix((bell(lowpass(x, 5000), 3200, -4), 0, 0), (block(by - 9, 0.05), 0, -5)))
    return out


@effect("movement", 1.0)
def paddle(rng):
    out = []
    for main, wash, high in (("splash_09", "splash_14", 420), ("splash_10", "splash_02", 520), ("slime_16", "splash_12", 360)):
        stroke = lowpass(take(f"water/{main}", 0.2, level=-22), 4000)
        trail = decay(bell(lowpass(take(f"water/{wash}", 0.3), 4500), 3200, -4), 0.35)
        out.append(mix((stroke, 0, 0), (trail, 0.015, -5), (bloop(high, high * 1.7, 0.11), 0.05, -9)))
    return out


@effect("movement", 1.0)
def flap(rng):
    out = []
    for cloth, swish, by, at in (("cloth", "swish-9", 5, 0.03), ("cloth-heavy", "swish-7", 7, 0.02), ("cloth", "swish-4", 8, 0.04)):
        wing = shift(take(f"rpg/{cloth}", 0.2, level=-20), by - 6)
        push = highpass(shift(take(f"swishes/{swish}", level=-16), by), 180)
        out.append(mix((push, 0, 0), (lowpass(wing, 3200), at, -4)))
    return out


@effect("movement")
def climb(rng):
    grabs = (("wood_misc_08", "guiro_short5", -2), ("wood_hit_07", "guiro_short", 0), ("wood_hit_08", "guiro_short2", 2), ("wood_hammer_01", "guiro_short4", -1))
    out = []
    for wood, bark, by in grabs:
        grip = shift(take(f"woodmetal/{wood}", 0.14, level=-20), by)
        grip = decay(lowpass(highpass(grip, 280), 3500), 0.16)
        claw = decay(lowpass(shift(take(f"guiro-legacy/{bark}", 0.13), by - 3), 4000), 0.2)
        out.append(mix((grip, 0, 0), (claw, 0.012, -6), (block(by - 8, 0.05), 0, -10)))
    return out


# ---- boxes


@effect("play", -1.0)
def box_shake(rng):
    layers = []
    for i, at in enumerate((0, 0.17, 0.34, 0.5)):
        thud = lowpass(take(f"cajon/Cajon_hit1_mp_rr{i % 2 + 1}", 0.16), 3000)
        rattle = bell(lowpass(take(f"woodmetal/wood_falling_0{(2, 4, 5, 2)[i]}", 0.2, level=-16), 5000), 3200, -4)
        layers += [(shift(thud, (0, 3, 1, 4)[i]), at, -4), (shift(rattle, -2 + i), at + 0.012, -3 - 0.5 * i)]
        layers += [(shift(take("rpg/beads", 0.12, level=-16), -7), at + 0.02, -17)]
        layers += [(marimba((A4, D5, A4, D5)[i], 0.12, "soft"), at, -8)]
    return [room(mix(*layers), -19)]


@effect("event", -2.0)
def box_open(rng):
    lid = lowpass(take("sfx1/wooded_box_open", 0.32), 4500)
    layers = [(lid, 0, 0), (shift(take("cajon/Cajon_hit1_mp_rr1", 0.15), 4), 0, -8), (block(-6, 0.08), 0, -9)]
    layers += [(kalimba(p, 0.6), 0.14 + 0.065 * i, -6 + i) for i, p in enumerate((G4, C5, D5, G5))]
    layers += [(glock(G6, 0.7), 0.4, -15)]
    return [room(mix(*layers), -18, 0.35)]


def _reveal(run, step, chord, ring, shine):
    layers = [(harp(p, 1.0), step * i, -8 + 5 * i / len(run)) for i, p in enumerate(run)]
    top = step * len(run)
    layers += [(marimba(p, ring), top + 0.006 * i, -3) for i, p in enumerate(chord)]
    layers += [(harp(p, ring * 1.3), top + 0.015 * i, -5) for i, p in enumerate(chord)]
    layers += [(glock(chord[-1] + 12, ring * 1.3), top, -10)]
    return layers + shine(top)


@effect("event")
def reveal(rng):
    def shine(top):
        return [(_shimmer("belltree/BellTree_Stroke_4_Mid", 0.9), top - 0.05, -17), (glock(G6, 0.8), top + 0.12, -14)]

    return [room(mix(*_reveal((C4, E4, G4, C5, E5, G5), 0.045, (C5, G5, C6), 1.3, shine)), -16, 0.5)]


@effect("event")
def reveal_rare(rng):
    def shine(top):
        bells = [(glock(p, 1.1), top + 0.13 * (i + 1), -12) for i, p in enumerate((E6, G6, C7))]
        tree = [(_shimmer("marktree/windchimes_fastAsc1", 1.5), 0.05, -14)]
        tree += [(_shimmer("belltree/BellTree_Stroke_6_Mid", 1.4), top, -14)]
        soft_roll = [(marimba(p, 0.2), top + 0.055 * i, -11 - 0.4 * i) for i, p in enumerate((E5, G5) * 7)]
        return bells + tree + soft_roll

    run = (C4, E4, G4, A4, C5, D5, E5, G5, A5)
    return [room(mix(*_reveal(run, 0.045, (C5, E5, G5, C6, E6), 2.2, shine)), -15, 0.7)]


# ---- critters: each a tiny motif on its own instrument


def _wind(folder, names):
    refs = [f"{folder}/{name}" for name in names]
    return lambda to: min(refs, key=lambda ref: abs(tuning(ref) - to))


CLARINET = _wind("clarinet", [f"DCClar_susLong_{p}_v2_rr1_sum" for p in ("D3", "F3", "A#3", "D4")])
OBOE = _wind("oboe-vib", [f"Oboe_Vib_{p}_v3_Main" for p in ("A#3", "D4")])
BASSOON = _wind("bassoon", [f"PSBassoon_{p}_v2_1" for p in ("C2", "G2", "C3")])
TRUMPET = _wind("trumpet", [f"Sum_SHTrumpet_harmonM-sus_{p}_v3_rr1" for p in ("G#3", "A#3", "D4")])
OCARINA = _wind("ocarina", [f"ocarina_{p}_sustain0" for p in ("A#4", "C5", "D5", "E5")])
RECORDER = _wind("recorder", [f"AltRecorder_SusVib_{p}_rr1_Main" for p in ("A#3", "C4", "D4")])
FLUTE = _wind("flute", [f"LDFlute_susNV_{p}_v3_1" for p in ("E4", "A4")])

SWELL = [(0, 0.5), (0.55, 1), (1, 0.35)]
PLUCKY = [(0, 1), (0.35, 0.75), (1, 0.15)]


@effect("critter")
def critter_fox(rng):
    # Sly: creeps up, waits on the top note, then hops away.
    line = phrase(
        CLARINET,
        [
            dict(at=0, to=E4, len=0.15, gain=-3, shape=[(0, 1), (1, 1)]),
            dict(at=0.15, to=G4, len=0.1, gain=-4, legato=True),
            dict(at=0.25, to=A4, len=0.36, gain=-1, legato=True, shape=SWELL, bend=[(0, -0.6), (0.2, 0), (1, 0)]),
            dict(at=0.7, to=D5, len=0.1, gain=0, shape=PLUCKY),
        ],
    )
    return [room(line, -15)]


@effect("critter")
def critter_beaver(rng):
    # Busy: three hammer knocks and a proud "done".
    line = phrase(
        BASSOON,
        [
            dict(at=0, to=G4 - 12, len=0.1, gain=-1, shape=PLUCKY),
            dict(at=0.14, to=G4 - 12, len=0.09, gain=-4, shape=PLUCKY),
            dict(at=0.28, to=G4 - 12, len=0.1, gain=-1, shape=PLUCKY),
            dict(at=0.46, to=C4, len=0.36, gain=0, shape=[(0, 1), (0.5, 0.85), (1, 0.3)], off=0.12),
        ],
    )
    knocks = [(block(-10, 0.06), at, -17) for at in (0, 0.14, 0.28)]
    return [room(mix((bell(highpass(line, 130), 520, 3), 0, 0), *knocks), -15)]


@effect("critter")
def critter_otter(rng):
    # Rolls over in the water: a marimba roll that slides up, and a plop.
    layers = []
    hits = 13
    for i in range(hits):
        at = 0.058 * i + rng.uniform(-0.003, 0.003)
        pair = (G4, C5) if i < 5 else (C5, E5) if i < 9 else (E5, G5)
        layers.append((marimba(pair[i % 2], 0.3), max(0, at), -11 + 8 * i / hits + rng.uniform(-1, 1)))
    layers += [(marimba(C5, 0.4), 0.058 * hits + 0.06, 0), (bloop(520, 1040, 0.09), 0.058 * hits + 0.06, -14)]
    return [room(mix(*layers), -16)]


@effect("critter")
def critter_hare(rng):
    # Hops: low-high, low-high, and one big jump.
    hops = ((C5, 0, -5), (G5, 0.075, -2), (D5, 0.27, -5), (A5, 0.345, -2), (D6, 0.6, 0))
    layers = [(xylo(p, 0.24, "ff" if p == D6 else "pp"), at, g) for p, at, g in hops]
    layers += [(marimba(p - 12, 0.14, "soft"), at, g - 10) for p, at, g in hops]
    return [room(bell(lowpass(mix(*layers), 6000), 3400, -4), -21)]


@effect("critter")
def critter_goat(rng):
    # Sure-footed: two firm leaps up, a quick turn, and stands there.
    line = phrase(
        OBOE,
        [
            dict(at=0, to=G4, len=0.11, gain=-3, shape=PLUCKY),
            dict(at=0.17, to=D5, len=0.12, gain=-1, shape=PLUCKY),
            dict(at=0.36, to=E5, len=0.07, gain=-2),
            dict(at=0.43, to=D5, len=0.5, gain=0, legato=True, shape=[(0, 0.85), (0.3, 1), (1, 0.3)], off=0.15),
        ],
    )
    return [room(bell(lowpass(line, 5000), 3000, -5), -15)]


@effect("critter")
def critter_red_panda(rng):
    # Sleepy and sweet: a lazy rocking figure that rings on.
    notes = ((E5, 0, -1), (C5, 0.19, -4), (D5, 0.38, -2), (G4, 0.62, 0))
    return [room(mix(*[(kalimba(p, 0.75), at, g) for p, at, g in notes])[: n(1.18)], -15)]


@effect("critter")
def critter_puffin(rng):
    # Waddles: left, right, left, and a comic "wah" when it stops.
    steps = ((G4, 0, 0.12), (E4, 0.17, 0.1), (G4, 0.32, 0.12), (A4, 0.52, 0.42))
    layers = []
    for p, at, length in steps:
        last = length > 0.3
        shape = [(0, 0.6), (0.3, 1), (1, 0.3)] if last else PLUCKY
        bend = [(0, -0.8), (0.25, 0), (0.8, 0), (1, -0.5)] if last else [(0, 0), (1, 0)]
        x = phrase(TRUMPET, [dict(at=0, to=p, len=length, shape=shape, bend=bend, off=0.06)])
        # The hand over the mute: a band that opens and closes.
        top = 1500 if last else 1100
        wah = arc(x, [(0, 500), (length * 0.4, top), (length, 550)], 1.1)
        layers.append((mix((norm(wah), 0, 0), (lowpass(x, 1800), 0, -8)), at, 0 if last else -3))
    return [room(lowpass(mix(*layers), 3600), -15)]


@effect("critter", -1.0)
def critter_hedgehog(rng):
    # Shy: tiny sniffs, a pause, and curls up.
    line = phrase(
        OCARINA,
        [
            dict(at=0, to=C6, len=0.07, gain=-2, shape=PLUCKY),
            dict(at=0.11, to=D6, len=0.07, gain=-3, shape=PLUCKY),
            dict(at=0.22, to=C6, len=0.08, gain=-2, shape=PLUCKY),
            dict(at=0.5, to=E6, len=0.09, gain=-2, shape=PLUCKY),
            dict(at=0.62, to=A5, len=0.28, gain=0, shape=[(0, 0.9), (0.4, 1), (1, 0.2)], bend=[(0, 0.7), (0.3, 0), (1, -0.3)], off=0.12),
        ],
    )
    return [room(line, -15)]


@effect("critter")
def critter_barn_owl(rng):
    # "Hoo ... hoo-hooo", soft and round.
    line = phrase(
        RECORDER,
        [
            dict(at=0, to=D5, len=0.2, gain=-2, shape=[(0, 0.6), (0.4, 1), (1, 0.3)], bend=[(0, -0.5), (0.3, 0), (1, -0.2)], off=0.08),
            dict(at=0.36, to=D5, len=0.1, gain=-4, shape=PLUCKY),
            dict(at=0.5, to=C5, len=0.56, gain=0, shape=[(0, 0.7), (0.35, 1), (1, 0.15)], bend=[(0, 0.6), (0.18, 0), (0.7, 0), (1, -0.7)], off=0.2),
        ],
    )
    return [room(lowpass(line, 3500), -12, 0.4)]


@effect("critter")
def critter_flying_squirrel(rng):
    # Leaps off, glides down in a long curve, and lifts at the end.
    line = phrase(
        FLUTE,
        [
            dict(at=0, to=E5, len=0.09, gain=-2, shape=[(0, 1), (1, 1)]),
            dict(at=0.085, to=G5, len=0.09, gain=-3, legato=True),
            dict(
                at=0.17, to=A5, len=0.78, gain=0, legato=True, off=0.14,
                shape=[(0, 0.9), (0.2, 1), (0.6, 0.6), (0.85, 0.95), (1, 0.3)],
                bend=[(0, 0), (0.08, 3), (0.2, 3), (0.62, -5), (0.7, -5), (0.92, 3), (1, 3)],
            ),
        ],
    )  # fmt: skip
    return [room(line, -14, 0.35)]


@effect("critter")
def critter_turtle(rng):
    # Unhurried: three wide steps on low wood, then a deep contented note.
    notes = ((C4, 0, -3, 0.3), (G4, 0.24, -5, 0.3), (E4, 0.48, -3, 0.3), (C4, 0.76, 0, 0.42))
    layers = [(marimba(p, ring, "soft"), at, g) for p, at, g, ring in notes]
    layers += [(harp(p, ring), at, g - 7) for p, at, g, ring in notes]
    return [room(mix(*layers), -15)]


@effect("critter")
def critter_frog(rng):
    # Two dry croaks on the woodblock, a gulp, and a leap to the top.
    layers = []
    for start, base in ((0, -9), (0.26, -6)):
        layers += [(block(base + i, 0.05), start + 0.028 * i, 5 - i) for i in range(5)]
    layers += [(bloop(260, 620, 0.12), 0.52, -9)]
    layers += [(marimba(G4, 0.16), 0.52, -4), (marimba(D5, 0.4), 0.66, 0)]
    return [room(mix(*layers), -17)]


@effect("critter")
def critter_koala(rng):
    # Drowsy: a slow slide down the clarinet, a yawn, and a soft kalimba nod.
    line = phrase(
        CLARINET,
        [
            dict(at=0, to=G4, len=0.26, gain=-2, shape=SWELL, bend=[(0, -0.5), (0.3, 0), (1, 0)]),
            dict(at=0.26, to=E4, len=0.5, gain=0, legato=True, off=0.16,
                 shape=[(0, 0.8), (0.4, 1), (1, 0.15)], bend=[(0, 1.5), (0.35, 0), (0.7, 0), (1, -1)]),
        ],
    )  # fmt: skip
    return [room(mix((lowpass(line, 3000), 0, 0), (kalimba(C5, 0.4), 0.72, -7)), -14, 0.35)]


@effect("critter")
def critter_bat(rng):
    # Three quick calls, and their echo from far away.
    calls = ((A5, 0, 0), (D6, 0.075, 0), (A5, 0.15, -1))
    layers = []
    for late, down in ((0, 0), (0.3, -8), (0.6, -15)):
        layers += [(glock(p, 0.2), at + late, g + down - 15) for p, at, g in calls]
        layers += [(marimba(p - 12, 0.2), at + late, g + down) for p, at, g in calls]
    return [room(bell(lowpass(mix(*layers), 5000), 3200, -4), -13, 0.4)]


# ---- the ten friends of 11_playtest_wishes.md

HARMONICA = _wind("harmonica", [f"Hohner-Special20_Normal_{p}" for p in ("C3", "E3", "C4", "E4")])
VIOLIN = _wind("violin", [f"LLVln_ArcoVib_{p}_p" for p in ("G4", "C5", "E5")])
CELLOS = _wind("cellos", [f"susvib_{p}_v1_1" for p in ("D2", "C3")])
TROMBONE = _wind("trombone", [f"tenortbn_sus_{p}_v2_1" for p in ("F2", "C3", "F3")])
SAX = _wind("sax", [f"BrettTenor_NV_Main_{p}_vl2_rr1" for p in ("D3", "F#3", "A#3")])
OPEN_TRUMPET = _wind("trumpet-open", [f"Sum_SHTrumpet_sus_{p}_v1_rr1" for p in ("A#3", "D4")])
BIG_OCARINA = _wind("big-ocarina", [f"StdOcarina_Sus_{p}" for p in ("B3", "D4", "E4")])
SOPRANO = _wind("soprano", [f"SopRecorder_Sus_{p}_rr1_Main" for p in ("G#4", "C5")])
PICCOLO = _wind("piccolo", [f"piccolo_{p}_sustain1" for p in ("G4", "C5", "G5")])


def flutter(x, rate, depth):
    """A player's flutter tongue or trembling bow: quick, soft dips in loudness."""
    t = np.arange(len(x)) / SR
    return x * (1 - depth * (0.5 - 0.5 * np.cos(2 * np.pi * rate * t)))


def pizz(to, name, bend=((0, 0), (1, 0)), ring=0.3):
    """A plucked violin string; `bend` slides the finger along it, (0..1, semitones)."""
    ref = f"violin-pizz/LLVln_Pizz_{name}_p_RR1"
    size = n(ring * 1.3)
    path = to - tuning(ref) + np.interp(np.linspace(0, 1, size), *zip(*bend))
    return fade(decay(norm(warp(take(ref), path)[:size]), ring), 0, 0.04)


@effect("critter")
def critter_pig(rng):
    # Snuffles about with its nose, then two reedy "oinks" that flip up.
    sniff = lowpass(take("guiro-legacy/guiro_short", 0.075), 1900)
    line = phrase(
        HARMONICA,
        [
            dict(at=0.3, to=G4, len=0.17, gain=-3, shape=[(0, 0.8), (0.4, 1), (1, 0.4)], bend=[(0, -4), (0.45, -3), (0.8, 3), (1, 3)], off=0.03),
            dict(at=0.54, to=G4, len=0.3, gain=0, shape=[(0, 0.8), (0.4, 1), (1, 0.3)], bend=[(0, -5), (0.4, -4), (0.7, 5), (1, 4)]),
        ],
    )
    snout = bell(lowpass(line, 3000), 1000, 5, 1.2)
    return [room(mix((sniff, 0, -7), (shift(sniff, 3), 0.11, -9), (snout, 0, 0)), -17)]


@effect("critter")
def critter_cougar(rng):
    # A chirpy fiddle "mew", a smaller one, and a purr in the cellos.
    mew = phrase(
        VIOLIN,
        [
            dict(at=0, to=D5, len=0.24, gain=0, shape=[(0, 0.5), (0.35, 1), (1, 0.3)], bend=[(0, -5), (0.35, 2), (1, -3)]),
            dict(at=0.31, to=E5, len=0.13, gain=-3, shape=[(0, 0.6), (0.5, 1), (1, 0.3)], bend=[(0, -4), (0.6, 2), (1, 1)]),
        ],
    )
    purr = phrase(CELLOS, [dict(at=0, to=C4, len=0.56, shape=[(0, 0.4), (0.4, 1), (1, 0.2)], bend=[(0, -1), (0.4, 0), (1, -2)], off=0.15)])
    return [room(mix((lowpass(mew, 4200), 0, 0), (flutter(lowpass(purr, 1600), 23, 0.9), 0.5, -2)), -16)]


@effect("critter")
def critter_lion(rng):
    # Puffs itself up, a very small proud "rawr" on the trombone, and a plink after it.
    line = phrase(
        TROMBONE,
        [
            dict(at=0, to=C4, len=0.09, gain=-5, shape=PLUCKY),
            dict(at=0.15, to=D4, len=0.6, gain=0, off=0.14,
                 shape=[(0, 0.4), (0.3, 1), (0.6, 0.9), (1, 0.2)], bend=[(0, -5), (0.3, 3), (0.55, 2), (1, -5)]),
        ],
    )  # fmt: skip
    growl = flutter(line, 27, 0.6)
    mouth = arc(growl, [(0, 450), (0.15, 450), (0.38, 1300), (0.75, 450)], 1.0)
    body = mix((norm(mouth), 0, 0), (lowpass(growl, 1500), 0, -7))
    return [room(mix((lowpass(body, 3200), 0, 0), (marimba(G5, 0.2), 0.86, -7)), -16)]


@effect("critter")
def critter_penguin(rng):
    # Two flat feet, and one short honk on the saxophone.
    honk = phrase(
        SAX,
        [
            dict(at=0.2, to=E4, len=0.08, gain=-4, shape=PLUCKY, off=0.03),
            dict(at=0.31, to=A4, len=0.27, gain=0, shape=[(0, 0.9), (0.4, 1), (1, 0.4)], bend=[(0, -3), (0.2, 0), (0.75, 0), (1, -3)]),
        ],
    )
    feet = [(block(-6, 0.09), 0, 4), (block(-9, 0.09), 0.1, 3)]
    return [room(mix((bell(lowpass(honk, 3500), 700, 3), 0, 0), *feet), -17)]


@effect("critter")
def critter_monkey(rng):
    # "Oo-oo, oo-OO!" on a round ocarina, with bongos under its feet.
    calls = ((E5, 0, 0.1, -4), (G5, 0.13, 0.1, -3), (E5, 0.36, 0.1, -3), (A5, 0.49, 0.2, 0))
    scoop = [(0, -3), (0.5, 0), (1, 1)]
    line = phrase(
        BIG_OCARINA,
        [dict(at=at, to=p, len=size, gain=g, shape=[(0, 0.6), (0.5, 1), (1, 0.5)], bend=scoop, off=0.04) for p, at, size, g in calls],
    )
    drums = [(0, "H", 0), (0.13, "H", -3), (0.36, "H", 0), (0.49, "L", 1), (0.72, "H", -4), (0.79, "L", -2)]
    hits = [(take(f"bongos/Bongo{which}_Hit1_v1_rr1_Mid", 0.14), at, g - 10) for at, which, g in drums]
    return [room(mix((line, 0, 0), *hits), -17)]


@effect("critter")
def critter_seal(rng):
    # Bright barks on an open trumpet, "arf, arf ... arf!", each with a quick mouth.
    layers = []
    for p, at, size, g in ((A4, 0, 0.11, -3), (A4, 0.18, 0.11, -3), (C5, 0.46, 0.19, 0)):
        bend = [(0, -4), (0.25, 0), (0.55, 0), (1, -6)]
        x = phrase(OPEN_TRUMPET, [dict(at=0, to=p, len=size, shape=[(0, 0.8), (0.3, 1), (1, 0.2)], bend=bend, off=0.04)])
        mouth = arc(x, [(0, 700), (size * 0.35, 2000), (size, 600)], 0.9)
        layers.append((mix((norm(mouth), 0, 0), (lowpass(x, 1800), 0, -6)), at, g))
    return [room(lowpass(mix(*layers), 3800), -16)]


@effect("critter")
def critter_octopus(rng):
    # Eight arms, eight bubbles: each a blop of water on a soft marimba bar.
    blops = (
        (G4, 0, -4), (C5, 0.09, -5), (A4, 0.17, -4), (E5, 0.29, -3),
        (D5, 0.42, -4), (G5, 0.5, -3), (E5, 0.6, -3), (C4, 0.82, 0),
    )  # fmt: skip
    layers = []
    for p, at, g in blops:
        hz = 440 * 2 ** ((p - 69) / 12)
        last = p == C4
        layers.append((bloop(hz * (1.5 if last else 0.75), hz * (0.95 if last else 1.6), 0.2 if last else 0.1), at, g))
        layers.append((marimba(p, 0.16, "soft"), at, g - 13))
    layers.append((lowpass(take("water/bubble_01", 0.4), 3000), 0.3, -16))
    return [room(mix(*layers), -15)]


@effect("critter")
def critter_reindeer(rng):
    # Two soft grunts of the cellos, a toss of the head, and its little bell.
    down = [(0, 1), (0.25, 0), (1, -3)]
    line = phrase(
        CELLOS,
        [
            dict(at=0, to=C4, len=0.13, gain=-3, shape=[(0, 0.8), (0.4, 1), (1, 0.2)], bend=down),
            dict(at=0.2, to=D4, len=0.24, gain=0, shape=[(0, 0.8), (0.4, 1), (1, 0.2)], bend=down, off=0.1),
        ],
    )
    grunt = highpass(bell(flutter(lowpass(line, 1500), 31, 0.45), 650, 6), 280)
    jingle = lowpass(take("sleigh/sleighbell2_hit_2", 0.3), 5000)
    bells = [(jingle, 0.52, -10), (jingle, 0.68, -14), (glock(D6, 0.4), 0.52, -6), (glock(A5, 0.4), 0.68, -8)]
    return [room(mix((grunt, 0, 0), *bells), -16)]


@effect("critter")
def critter_easter_bunny(rng):
    # A quick double squeak, then one hop: a string that slides up, and a soft landing.
    line = phrase(
        SOPRANO,
        [
            dict(at=0, to=A5, len=0.07, gain=-3, shape=PLUCKY, bend=[(0, -3), (1, 2)], off=0.03),
            dict(at=0.1, to=C6, len=0.09, gain=-2, shape=PLUCKY, bend=[(0, -3), (1, 2)], off=0.03),
        ],
    )
    hop = pizz(G4, "G4", [(0, -2), (0.08, 0), (0.45, 10), (1, 12)], 0.6)
    land = [(pizz(C5, "E5", ring=0.35), 0.62, 0), (block(-7, 0.07), 0.62, -9)]
    return [room(mix((lowpass(line, 4500), 0, -2), (highpass(hop, 330), 0.3, 1), *land), -17)]


@effect("critter")
def critter_spider(rng):
    # Eight tiny feet, tip-tap, a harp thread, and a small friendly squeak.
    layers = []
    for i in range(8):
        at = 0.07 * i + (0.09 if i > 3 else 0)
        layers.append((block(3 if i % 2 else 7, 0.05), at, 0 if i % 2 else 3))
    layers += [(highpass(harp(p, 0.4), 450), at, -9) for p, at in ((D5, 0.7), (A5, 0.76))]
    squeak = phrase(PICCOLO, [dict(at=0, to=D6, len=0.13, shape=[(0, 0.5), (0.5, 1), (1, 0.3)], bend=[(0, -4), (0.6, 0), (1, 1)])])
    layers.append((lowpass(squeak, 4000), 0.88, -5))
    return [room(mix(*layers), -17)]
