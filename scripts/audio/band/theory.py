"""Notes, chords and ukulele fingerings. Middle C is C4 = MIDI 60."""

import itertools
import re

LETTERS = {"c": 0, "d": 2, "e": 4, "f": 5, "g": 7, "a": 9, "b": 11}
MAJOR = [0, 2, 4, 5, 7, 9, 11]
MINOR = [0, 2, 3, 5, 7, 8, 10]
NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]

QUALITIES = {
    "": [0, 4, 7],
    "m": [0, 3, 7],
    "7": [0, 4, 7, 10],
    "maj7": [0, 4, 7, 11],
    "m7": [0, 3, 7, 10],
    "6": [0, 4, 7, 9],
    "m6": [0, 3, 7, 9],
    "9": [0, 4, 7, 10, 2],
    "m9": [0, 3, 7, 10, 2],
    "add9": [0, 4, 7, 2],
    "69": [0, 4, 7, 9, 2],
    "dim": [0, 3, 6],
    "dim7": [0, 3, 6, 9],
    "m7b5": [0, 3, 6, 10],
    "aug": [0, 4, 8],
    "sus4": [0, 5, 7],
    "sus2": [0, 2, 7],
    "7sus4": [0, 5, 7, 10],
    "9sus4": [0, 5, 7, 10, 2],
    "5": [0, 7],
}


def pitch_class(name):
    """"Bb" to 10."""
    pc = LETTERS[name[0].lower()]
    for mark in name[1:]:
        pc += {"#": 1, "b": -1}[mark]
    return pc % 12


def note(name):
    """"C4" to 60, "Bb3" to 58."""
    m = re.fullmatch(r"([A-Ga-g])([#b]*)(-?\d)", name)
    if not m:
        raise ValueError(f"not a note: {name}")
    pc = LETTERS[m[1].lower()] + m[2].count("#") - m[2].count("b")
    return pc + 12 * (int(m[3]) + 1)


def name_of(midi):
    return f"{NAMES[midi % 12]}{midi // 12 - 1}"


class Chord:
    """A chord symbol such as "Gm7" or "C/G"."""

    def __init__(self, symbol):
        self.symbol = symbol
        body, _, bass = symbol.partition("/")
        m = re.fullmatch(r"([A-G][#b]?)(.*)", body)
        if not m or m[2] not in QUALITIES:
            raise ValueError(f"unknown chord: {symbol}")
        self.root = pitch_class(m[1])
        self.quality = m[2]
        self.steps = QUALITIES[m[2]]
        self.pcs = [(self.root + s) % 12 for s in self.steps]
        self.bass = pitch_class(bass) if bass else self.root

    def near(self, target, pc):
        """The note of pitch class pc nearest to the MIDI note target."""
        return min((p for p in range(target - 12, target + 13) if p % 12 == pc),
                   key=lambda p: (abs(p - target), p))

    def tone(self, step):
        """Pitch class of a chord step: 1, 3, 5, 7 (6th or 5th if there is none), 9."""
        n = {1: 0, 3: 1, 5: 2, 7: 3, 9: 4}[step]
        if n >= len(self.pcs):
            n = {3: 0, 4: 1}[n]
        return self.pcs[n]

    def voicing(self, low, high, count=3, previous=None):
        """Close voicing inside low..high, moving as little as possible from previous."""
        want = list(dict.fromkeys(self.pcs))
        if len(want) > count:  # the fifth goes first, then the root
            for step in (2, 0):
                if len(want) > count and self.pcs[step] in want:
                    want.remove(self.pcs[step])
        want = want[:count]
        high = max(high, low + 12)
        pool = [p for p in range(low, high + 1) if p % 12 in want]
        best, best_cost = None, 1e9
        for combo in itertools.combinations(pool, count):
            missing = len(set(want) - {p % 12 for p in combo})
            spread = combo[-1] - combo[0]
            gaps = sum(1 for a, b in zip(combo, combo[1:]) if b - a < 3)
            if previous:
                move = sum(abs(a - b) for a, b in zip(combo, previous))
            else:
                move = abs(sum(combo) / count - (low + high) / 2) * 2
            cost = missing * 40 + move + gaps * 3 + max(0, spread - 14) * 2
            if cost < best_cost:
                best, best_cost = combo, cost
        return best


UKULELE = [67, 60, 64, 69]  # strings 4 to 1, re-entrant: G4 C4 E4 A4


def ukulele(chord, previous=None, position=0):
    """Playable fingering as four MIDI notes, string 4 to string 1."""
    essential = {chord.pcs[0], chord.pcs[1]}
    if len(chord.pcs) > 3:
        essential.add(chord.pcs[3])
    best, best_cost = None, 1e9
    choices = [[f for f in ([0] if position < 4 else []) + list(range(max(1, position), position + 5))
                if (s + f) % 12 in chord.pcs] for s in UKULELE]
    for frets in itertools.product(*choices):
        used = [f for f in frets if f]
        if used and max(used) - min(used) > 3:
            continue
        notes = [s + f for s, f in zip(UKULELE, frets)]
        missing = len(essential - {n % 12 for n in notes})
        cost = missing * 30 + sum(frets) + 2 * (4 - len({n % 12 for n in notes}))
        if previous:
            cost += 0.4 * sum(abs(a - b) for a, b in zip(notes, previous))
        if cost < best_cost:
            best, best_cost = notes, cost
    return best
