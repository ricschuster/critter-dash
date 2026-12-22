"""Scores: pieces, tracks, and short texts for notes, strums, bass lines and drums.

Beats count from 0 inside the piece, bars from 1. See ../README.md for the notation.
"""

import re
import zlib
from dataclasses import dataclass, field
from fractions import Fraction

import numpy as np

from .instruments import get
from .theory import MAJOR, MINOR, Chord, note, pitch_class, ukulele


@dataclass
class Event:
    beat: float
    length: float
    pitch: object  # MIDI note, or the name of a percussion sound
    vel: float
    art: str = ""  # "", "stac", "sus", "ring"
    slur_in: bool = False
    slur_out: bool = False
    shift: float = 0.0  # seconds, for strums and grace notes
    accent: float = 0.0
    fall: float = 0.0  # seconds of extra fade at the end


@dataclass
class Track:
    piece: object
    name: str
    instrument: object
    level: float = -10.0  # loudness of the whole track in LU against the mix
    pan: float = None
    send: float = None
    eq: list = None
    low_cut: float = None
    drive: float = 0.0
    width: float = 0.7
    loose: float = 5.0  # timing spread in ms
    late: float = 0.0  # ms behind (or ahead of) the beat
    stretch: bool = False
    events: list = field(default_factory=list)

    # --- melodies ----------------------------------------------------------------

    def line(self, text, bar=1, vel=0.7, octave=0, arc=0.12, cresc=0.0, key=None, transpose=0):
        """Notes from text. arc: swell towards the middle of each phrase (between rests).
        cresc: change of velocity from start to end."""
        start = (bar - 1) * self.piece.beats
        notes = _parse(text, key or self.piece.key, self.piece.minor and key is None, self.piece.beats)
        end = notes[-1][0] + notes[-1][1] if notes else 1
        phrases, current = [], []
        for item in notes:
            if item[2] is None:
                if current:
                    phrases.append(current)
                current = []
            else:
                current.append(item)
        if current:
            phrases.append(current)
        for phrase in phrases:
            first, last = phrase[0][0], phrase[-1][0] + phrase[-1][1]
            for i, (beat, length, pitches, marks, slur, grace) in enumerate(phrase):
                where = (beat - first) / max(last - first, 0.01)
                v = vel + arc * (np.sin(np.pi * min(1, where * 1.15 + 0.1)) - 0.6) + cresc * beat / end
                accent = 0.0
                if ">" in marks:
                    accent += 0.14
                if "<" in marks:
                    accent -= 0.14
                art = "stac" if "." in marks else ""
                slur_in = i > 0 and phrase[i - 1][4]
                for n, p in enumerate(pitches):
                    p += 12 * octave + transpose
                    if grace is not None and n == 0:
                        self.events.append(Event(start + beat, 0.12, grace + 12 * octave + transpose,
                                                 v - 0.12, "stac", shift=-0.075))
                    self.events.append(Event(start + beat, length, p, v, art, slur_in, slur and i + 1 < len(phrase),
                                             accent=accent, shift=0.012 * n * (len(pitches) > 2)))
        return self

    # --- accompaniment from the chords ---------------------------------------------

    def _slots(self, pattern, bar, bars):
        """Yields (beat, character, slot length) over the bars; the pattern repeats per bar
        ("|" in it separates bars that take turns)."""
        rows = [re.sub(r"\s", "", row) for row in pattern.strip().strip("|").split("|")]
        for b in range(bars):
            row = rows[b % len(rows)]
            step = self.piece.beats / len(row)
            for i, ch in enumerate(row):
                yield (bar - 1 + b) * self.piece.beats + i * step, ch, step, i, row

    def strum(self, pattern, bar=1, bars=1, vel=0.62, spread=0.011, position=0, strings=4):
        """Ukulele strums: D and U strong, d and u soft, x muted chuck, "." let ring, "-" stop."""
        chuck = self.piece.track(f"{self.name} chuck", "uke_body", level=self.level - 14, pan=self.pan,
                                 send=self.send, stretch=self.stretch) if "x" in pattern else None
        previous = None
        open_notes = []

        def close(beat):
            for e in open_notes:
                e.length = max(0.05, beat - e.beat)
            open_notes.clear()

        for beat, ch, step, _, _ in self._slots(pattern, bar, bars):
            if ch == ".":
                continue
            close(beat)
            if ch == "-":
                continue
            if ch == "x":
                chuck.events.append(Event(beat, step, "chuck", vel))
                continue
            previous = ukulele(self.piece.chord_at(beat), previous, position)
            notes = previous[-strings:]
            if ch in "Uu":
                notes = notes[::-1][:3]
            v = vel - (0.2 if ch in "du" else 0) - (0.06 if ch in "Uu" else 0)
            for i, p in enumerate(notes):
                e = Event(beat, step, p, v - 0.03 * i, shift=i * spread * (0.8 if ch in "Uu" else 1))
                self.events.append(e)
                open_notes.append(e)
        close((bar - 1 + bars) * self.piece.beats)
        return self

    def pick(self, pattern, bar=1, bars=1, vel=0.6, position=0):
        """Fingerpicking: digits 1 to 4 are ukulele strings (4 is the G string, 3 the lowest C);
        "+" joins strings: "3+1 . 2 . 4 . 2 ." is written "(31).2.4.2."."""
        ringing = {}
        previous = None
        end = (bar - 1 + bars) * self.piece.beats
        for beat, cell, step, i, _ in self._cells(pattern, bar, bars):
            chord = self.piece.chord_at(beat)
            if previous is None or previous[0] is not chord:
                for e in ringing.values():  # the hand moves: old strings stop
                    e.length = min(e.length, beat - e.beat)
                ringing = {}
                previous = (chord, ukulele(chord, previous and previous[1], position))
            if cell == ".":
                continue
            for n, s in enumerate(cell):
                p = previous[1][4 - int(s)]
                if s in ringing:
                    ringing[s].length = beat - ringing[s].beat
                e = Event(beat, end - beat, p, vel - 0.07 * (i % 2) + 0.05 * (s == "3"), shift=0.006 * n)
                ringing[s] = e
                self.events.append(e)
        for e in ringing.values():
            e.length = min(e.length, self.piece.beats)
        return self

    def _cells(self, pattern, bar, bars):
        rows = [re.findall(r"\(([^)]*)\)|(\S)", row) for row in pattern.strip().strip("|").split("|")]
        rows = [[a or b for a, b in row] for row in rows]
        for b in range(bars):
            row = rows[b % len(rows)]
            step = self.piece.beats / len(row)
            for i, cell in enumerate(row):
                yield (bar - 1 + b) * self.piece.beats + i * step, cell, step, i, row

    def comp(self, pattern, bar=1, bars=1, low="C4", high="C5", count=3, vel=0.6, length=None, roll=0.0):
        """Chords in close position with smooth voice leading. X strong, x normal, o soft,
        "." rest, "=" hold on."""
        previous = sounding = None
        held = []
        for beat, ch, step, _, _ in self._slots(pattern, bar, bars):
            chord = self.piece.chord_at(beat)
            if ch == "=" and held and chord is not sounding:
                ch = "o"  # a held chord moves along when the harmony does
            if ch == "=":
                for e in held:
                    e.length += step
                continue
            if ch == ".":
                held = []
                continue
            sounding = chord
            previous = chord.voicing(note(low), note(high), count, previous)
            v = vel + {"X": 0.12, "x": 0.0, "o": -0.16}[ch]
            held = [Event(beat, length or step, p, v, shift=i * roll) for i, p in enumerate(previous)]
            self.events += held
        return self

    def arp(self, pattern, bar=1, bars=1, low="C4", high="C6", vel=0.55, length=None):
        """Broken chords: digits count chord notes upward from low (1 is the lowest)."""
        for beat, ch, step, i, row in self._slots(pattern, bar, bars):
            if ch == ".":
                continue
            chord = self.piece.chord_at(beat)
            pool = [p for p in range(note(low), note(high) + 1) if p % 12 in chord.pcs]
            self.events.append(Event(beat, length or step, pool[(int(ch) - 1) % len(pool)],
                                     vel + (0.08 if i == 0 else 0) - 0.05 * (i % 2)))
        return self

    def bass(self, pattern, bar=1, bars=1, low="E1", vel=0.7, length=0.92):
        """Bass by chord step: 1 3 5 6 8, lower case letters: l is the fifth below the root,
        a leads by a semitone into the next chord's root, w by a scale step; "=" holds on."""
        last = None
        base = note(low)
        for beat, ch, step, i, _ in self._slots(pattern, bar, bars):
            if ch == ".":
                last = None
                continue
            if ch == "=":
                if last:
                    last.length += step * length
                continue
            chord = self.piece.chord_at(beat)
            root = next(p for p in range(base, base + 12) if p % 12 == chord.bass)
            if ch in "aw":
                nxt = self.piece.chord_at(beat + step)
                goal = next(p for p in range(base, base + 12) if p % 12 == nxt.bass)
                here = last.pitch if last else root
                if ch == "a":
                    p = goal - 1 if here <= goal else goal + 1
                else:
                    scale = self.piece.scale_pcs()
                    p = goal
                    move = -1 if here <= goal else 1
                    p += move
                    while p % 12 not in scale:
                        p += move
            elif ch == "l":
                p = root - 12 + (chord.tone(5) - chord.root) % 12
                if p < 28:
                    p += 12
            else:
                pc = chord.bass if ch in "18" else chord.tone(5 if ch == "6" else int(ch))
                p = root + (pc - root) % 12
                if ch == "6":
                    p += 2
                if ch == "8":
                    p = root + 12
            last = Event(beat, step * length, p, vel + (0.06 if i == 0 else 0))
            self.events.append(last)
        return self

    # --- drums -----------------------------------------------------------------------

    def beat(self, pattern, bar=1, bars=1, sound="hit", vel=0.6, cresc=0.0):
        """Drum text: X accent, x normal, o soft, "," very soft, "." rest."""
        total = bars * self.piece.beats
        first = (bar - 1) * self.piece.beats
        for beat, ch, step, _, _ in self._slots(pattern, bar, bars):
            if ch == ".":
                continue
            v = vel + {"X": 0.18, "x": 0.0, "o": -0.18, ",": -0.32}[ch] + cresc * (beat - first) / total
            self.events.append(Event(beat, step, sound, v))
        return self

    def hit(self, sound, bar, beat=1.0, vel=0.6, length=1.0):
        """One sound; beat counts from 1 and may be a fraction."""
        self.events.append(Event((bar - 1) * self.piece.beats + beat - 1, length, sound, vel))
        return self


class Piece:
    def __init__(self, id, bpm, bars, key="C", beats=4, swing=0.0, swing16=0.0, loop=True, lufs=None,
                 seed=1, length=None, room=1.0, tilt=0.0):
        """swing 0 to 1 (1 is a full triplet). length: seconds, for stingers."""
        self.id, self.bpm, self.bars, self.beats = id, bpm, bars, beats
        self.minor = key.endswith("m")
        self.key = key.rstrip("m")
        self.swing, self.swing16 = swing, swing16
        self.loop = loop
        self.lufs = lufs if lufs is not None else (-18.0 if loop else -16.0)
        self.seed, self.length, self.room, self.tilt = seed, length, room, tilt
        self.tracks = {}
        self._chords = []

    @property
    def total_beats(self):
        return self.bars * self.beats

    @property
    def has_stretch(self):
        return any(t.stretch for t in self.tracks.values())

    def scale_pcs(self):
        root = pitch_class(self.key)
        return [(root + s) % 12 for s in (MINOR if self.minor else MAJOR)]

    def track(self, name, instrument=None, **mix):
        """Gets the track, or makes it with its mix settings (see mix.py DEFAULTS)."""
        if name not in self.tracks:
            self.tracks[name] = Track(self, name, get(instrument or name), **mix)
        return self.tracks[name]

    def chords(self, text, bar=1):
        """Chord chart: bars between "|", chords in a bar share it evenly; "%" repeats."""
        last = None
        for i, cell in enumerate(text.strip().strip("|").split("|")):
            names = cell.split()
            for j, name in enumerate(names):
                chord = last if name == "%" else Chord(name)
                last = chord
                self._chords.append(((bar - 1 + i) * self.beats + j * self.beats / len(names), chord))
        self._chords.sort(key=lambda c: c[0])
        return self

    def chord_at(self, beat):
        beat %= self.total_beats
        found = self._chords[-1][1]
        for start, chord in self._chords:
            if start > beat + 1e-6:
                break
            found = chord
        return found

    def seconds(self, beat):
        """Time of a beat with swing."""
        whole = np.floor(beat)
        part = beat - whole
        if self.swing:
            mid = 0.5 + self.swing / 6
            part = part / 0.5 * mid if part < 0.5 else mid + (part - 0.5) / 0.5 * (1 - mid)
        if self.swing16:
            half = np.floor(part * 2) / 2
            q = part - half
            mid = 0.25 + self.swing16 / 12
            part = half + (q / 0.25 * mid if q < 0.25 else mid + (q - 0.25) / 0.25 * (0.5 - mid))
        return float((whole + part) * 60 / self.bpm)

    def performance(self, track):
        """The track's events as played: list of (event, start s, end s, velocity)."""
        rng = np.random.default_rng(zlib.crc32(f"{self.id}/{track.name}/{self.seed}".encode()))
        track.instrument.reset()
        out = []
        moment = {}
        for e in sorted(track.events, key=lambda e: (e.beat, e.shift)):
            # Notes struck together share their looseness, as from one hand.
            if e.beat not in moment:
                moment[e.beat] = (float(np.clip(rng.normal(0, track.loose), -2 * track.loose, 2 * track.loose)),
                                  rng.normal(0, 0.03))
            drift, touch = moment[e.beat]
            on_beat = e.beat % self.beats
            metric = 0.05 if on_beat == 0 else 0.02 if on_beat == self.beats / 2 else -0.02 if on_beat % 1 else 0.0
            v = float(np.clip(e.vel + e.accent + metric + touch + rng.normal(0, 0.015), 0.08, 1.0))
            start = self.seconds(e.beat) + (drift + track.late) / 1000 + e.shift
            end = self.seconds(e.beat + e.length) + drift / 1000
            out.append((e, start, max(end, start + 0.03), v))
        return out


def degree(text, key, minor):
    """Scale degree to MIDI: "1" is the key note at or above C4; "'" and "," move by octaves,
    "+4" is raised, "-6" is lowered."""
    m = re.fullmatch(r"([+-]*)(1[0-5]|[1-9])([',]*)", text)
    if not m:
        return None
    n = int(m[2]) - 1
    scale = MINOR if minor else MAJOR
    p = 60 + pitch_class(key) + scale[n % 7] + 12 * (n // 7)
    return p + m[1].count("+") - m[1].count("-") + 12 * (m[3].count("'") - m[3].count(","))


def _pitch(text, key, minor):
    p = degree(text, key, minor)
    return p if p is not None else note(text)


def _parse(text, key, minor, beats):
    """Gives [beat, length, pitches or None, marks, slurred to next, grace pitch]."""
    out = []
    at, length, slurring = 0.0, 1.0, False
    chord_text = re.sub(r"\[([^\]]*)\]", lambda m: "[" + "_".join(m[1].split()) + "]", text)
    for token in re.sub(r"([()|])", r" \1 ", chord_text).split():
        if token == "|":
            if abs(at / beats - round(at / beats)) > 1e-6:
                raise ValueError(f"bar line at beat {at} in: {text}")
            continue
        if token == "(":
            slurring = True
            continue
        if token == ")":
            slurring = False
            if out:
                out[-1][4] = False
            continue
        body, _, size = token.partition(":")
        size_marks = re.search(r"[.><]+$", size)
        marks = ""
        if size:
            m = re.fullmatch(r"([\d./]*?\d)([.><]*)", size) if size_marks else re.fullmatch(r"([\d./]+)()", size)
            if not m:
                raise ValueError(f"bad length in {token}")
            length = float(Fraction(m[1])) if "/" in m[1] else float(m[1])
            marks = m[2]
        else:
            m = re.fullmatch(r"(.*?)([.><]*)", body)
            body, marks = m[1], m[2]
        grace = None
        if "^" in body:
            first, body = body.split("^")
            grace = _pitch(first, key, minor)
        if body == "r":
            pitches = None
        elif body.startswith("["):
            pitches = [_pitch(p, key, minor) for p in body.strip("[]").split("_")]
        else:
            pitches = [_pitch(body, key, minor)]
        out.append([at, length, pitches, marks, slurring, grace])
        at += length
    if abs(at / beats - round(at / beats)) > 1e-6:
        raise ValueError(f"text ends at beat {at}, not on a bar: {text}")
    return out
