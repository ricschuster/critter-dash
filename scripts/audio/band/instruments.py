"""The instruments of the band. Ranges are where the samples hold up, not the real limits."""

from functools import lru_cache

import numpy as np

from .library import Zone, analyse, match
from .theory import note

VSCO = "vsco"
VCSL = "vcsl"
_IDIO = "Idiophones/Struck Idiophones/"
_MEM = "Membranophones/Struck Membranophones/"


class Instrument:
    """A pitched instrument.

    arts: articulation to (library, patterns). "sus" is the main one; "stac" is taken by
    itself for short notes. bar=True for struck bars and tines, whose overtones are not
    harmonic. ring: seconds of fade after the note's end; None lets it die away by itself.
    """

    pitched = True

    def __init__(self, name, low, high, arts, bar=False, sustained=False, ring=0.1, skip=(),
                 short=0.0, spread=3):
        self.name = name
        self.low, self.high = note(low), note(high)
        self.arts, self.bar, self.sustained = arts, bar, sustained
        self.ring, self.skip, self.short, self.spread = ring, skip, short, spread
        self._zones = {}
        self._turn = {}

    def zones(self, art="sus"):
        if art not in self._zones:
            lib, patterns = self.arts[art]
            files = match(lib, patterns, self.skip)
            held = self.sustained and art == "sus"
            data = analyse(lib, files, True, self.bar, held)
            zones = [Zone(lib, f, data[f]) for f in files]
            # Takes that slide are left out; the kalimba is tuned its own way and may be far off.
            self._zones[art] = [z for z in zones if abs(z.cents) < (75 if self.bar else 40)]
        return self._zones[art]

    def reset(self):
        self._turn = {}

    def pick(self, midi, velocity, art="sus"):
        """The best zone, taking turns between equal ones."""
        zones = self.zones(art)
        gap = min(abs(z.midi - midi) for z in zones)
        near = [z for z in zones if abs(z.midi - midi) == gap]
        layers = sorted({z.layer for z in near})
        want = layers[min(len(layers) - 1, int(velocity * len(layers)))]
        near = [z for z in near if z.layer == want]
        if len(near) == 1 and not self.sustained:
            # No second take: let the neighbour note step in for every other stroke.
            others = [z for z in zones if z.layer == want and 0 < abs(z.midi - midi) - gap <= self.spread
                      and abs(z.midi - midi) <= self.spread]
            others.sort(key=lambda z: abs(z.midi - midi))
            near += others[:1]
        turn = self._turn.get((art, midi), 0)
        self._turn[(art, midi)] = turn + 1
        return near[turn % len(near)]


class Percussion:
    """Unpitched sounds by name: {"hit": (library, patterns)}."""

    pitched = False
    sustained = False
    ring = None

    def __init__(self, name, sounds, crest=0.35):
        self.name, self.sounds, self.crest = name, sounds, crest
        self._zones = {}
        self._turn = {}

    def reset(self):
        self._turn = {}

    def zones(self, sound):
        if sound not in self._zones:
            lib, patterns = self.sounds[sound]
            files = match(lib, patterns)
            data = analyse(lib, files, False, False, False, self.crest)
            self._zones[sound] = [Zone(lib, f, data[f]) for f in files]
        return self._zones[sound]

    def pick(self, sound, velocity):
        zones = self.zones(sound)
        layers = sorted({z.layer for z in zones})
        want = layers[min(len(layers) - 1, int(velocity * len(layers)))]
        near = [z for z in zones if z.layer == want]
        turn = self._turn.get(sound, 0)
        self._turn[sound] = turn + 1
        return near[turn % len(near)]


def _i(name, low, high, arts, **more):
    return Instrument(name, low, high, arts, **more)


PITCHED = {i.name: i for i in [
    # plucked
    _i("ukulele", "C4", "C6", {"sus": ("uke", ["samples/[A-G]*.flac"])}, ring=0.09),
    _i("strumstick", "D3", "D5", {"sus": (VCSL, ["Chordophones/Composite Chordophones/Strumstick/Finger/*_Main_*"])}, ring=0.12),
    _i("harp", "C2", "G6", {"sus": (VCSL, ["Chordophones/Composite Chordophones/Folk Harp/EWHarp_Normal_*"])}, ring=0.5),
    _i("bass", "E1", "G3", {"sus": (VSCO, ["Strings/Solo Contrabass/Pizz/*"])}, ring=0.09),
    _i("pizz_low", "C2", "D4", {"sus": (VSCO, ["Strings/Cello Section/pizzT/*"])}, ring=0.3),
    _i("pizz", "C3", "C5", {"sus": (VSCO, ["Strings/Viola Section/pizz/*"])}, ring=0.3),
    _i("pizz_high", "G3", "E6", {"sus": (VSCO, ["Strings/Violin Section/Pizz/*"])}, ring=0.3),
    _i("fiddle_pizz", "G3", "A6", {"sus": (VSCO, ["Strings/Solo Violin/Pizz/*"])}, ring=0.3),
    # bowed
    _i("fiddle", "G3", "C6", {"sus": (VSCO, ["Strings/Solo Violin/Arco Vib/*"]),
                               "stac": (VSCO, ["Strings/Solo Violin/spic/*"])}, sustained=True, ring=0.07, short=0.22),
    _i("violins", "G3", "D6", {"sus": (VSCO, ["Strings/Violin Section/susVib/*"]),
                                "stac": (VSCO, ["Strings/Violin Section/Spic/*"])}, sustained=True, ring=0.22, short=0.2),
    _i("violas", "C3", "A5", {"sus": (VSCO, ["Strings/Viola Section/susvib/*"]),
                               "stac": (VSCO, ["Strings/Viola Section/spic/*"])}, sustained=True, ring=0.22, short=0.2),
    _i("cellos", "C2", "F4", {"sus": (VSCO, ["Strings/Cello Section/susvib/*"]),
                               "stac": (VSCO, ["Strings/Cello Section/spic/*"])}, sustained=True, ring=0.22, short=0.2),
    # winds
    _i("flute", "C4", "C7", {"sus": (VSCO, ["Woodwinds/Flute/susvib/*"]),
                              "stac": (VSCO, ["Woodwinds/Flute/stac/*"])}, sustained=True, ring=0.08, short=0.2),
    _i("piccolo", "G4", "G7", {"sus": (VSCO, ["Woodwinds/Piccolo/Sus/*"]),
                                "stac": (VSCO, ["Woodwinds/Piccolo/Stac/*"])}, sustained=True, ring=0.07, short=0.2),
    _i("clarinet", "D3", "A#6", {"sus": (VSCO, ["Woodwinds/Clarinet/susLong/*"]),
                                 "stac": (VSCO, ["Woodwinds/Clarinet/stac/*"])}, sustained=True, ring=0.08, short=0.2),
    _i("oboe", "A#3", "G6", {"sus": (VSCO, ["Woodwinds/Oboe/Vib/*"]),
                             "stac": (VSCO, ["Woodwinds/Oboe/Stacc/*"])}, sustained=True, ring=0.08, short=0.2),
    _i("bassoon", "A#1", "D5", {"sus": (VSCO, ["Woodwinds/Bassoon/vib/*", "Woodwinds/Bassoon/sus/*A#0*"]),
                                "stac": (VSCO, ["Woodwinds/Bassoon/stac/*"])}, sustained=True, ring=0.08, short=0.2),
    _i("recorder", "F4", "F6", {"sus": (VCSL, ["Aerophones/Edge-blown Aerophones/Baroque Alto Recorder/SusVib/*"]),
                                "stac": (VCSL, ["Aerophones/Edge-blown Aerophones/Baroque Alto Recorder/Staccato/*"])},
       sustained=True, ring=0.07, short=0.2),
    _i("ocarina", "A5", "C7", {"sus": (VCSL, ["Aerophones/Edge-blown Aerophones/Ocarina, Small/Sustain/*"]),
                               "stac": (VCSL, ["Aerophones/Edge-blown Aerophones/Ocarina, Small/Staccato/*"])},
       sustained=True, ring=0.07, short=0.2),
    _i("harmonica", "C3", "C7", {"sus": (VCSL, ["Aerophones/Free Aerophones/Harmonica-Hohner-Super64/Sustains/Normal/*"])},
       sustained=True, ring=0.08),
    _i("harmonica_accent", "C3", "C7", {"sus": (VCSL, ["Aerophones/Free Aerophones/Harmonica-Hohner-Super64/Sustains/Accented/*"])},
       sustained=True, ring=0.08),
    _i("trumpet", "A3", "C6", {"sus": (VSCO, ["Brass/Trumpet/susvib/*"]),
                               "stac": (VSCO, ["Brass/Trumpet/stac/*"])}, sustained=True, ring=0.08, short=0.2),
    _i("trumpet_mute", "A3", "C6", {"sus": (VSCO, ["Brass/Trumpet/harmonM-sus/*"])}, sustained=True, ring=0.08),
    _i("horn", "A#1", "F5", {"sus": (VSCO, ["Brass/F Horn/sus/*"]),
                             "stac": (VSCO, ["Brass/F Horn/stac/*"])}, sustained=True, ring=0.12, short=0.2),
    # struck and tines
    _i("marimba", "F2", "C7", {"sus": (VCSL, [_IDIO + "Marimba/*"])}, bar=True, ring=None, spread=4),
    _i("xylophone", "G4", "C8", {"sus": (VCSL, [_IDIO + "Xylophone/Medium Mallets/*"])}, bar=True, ring=None, spread=4),
    _i("balafon", "C#3", "F5", {"sus": (VCSL, [_IDIO + "Balafon/Soft Mallet/*"])}, bar=True, ring=None, spread=4),
    _i("vibraphone", "F3", "E6", {"sus": (VCSL, [_IDIO + "Vibraphone/Soft Mallets/*"])}, bar=True, ring=0.35),
    _i("glockenspiel", "E5", "C8", {"sus": (VCSL, [_IDIO + "Glockenspiel/*"])}, bar=True, ring=None),
    _i("chimes", "C4", "C7", {"sus": (VCSL, [_IDIO + "Hand Chimes/*"])}, bar=True, ring=0.6),
    _i("kalimba", "G3", "B5", {"sus": (VCSL, ["Idiophones/Plucked Idiophones/Kalimba, Tanzania/*"])}, bar=True, ring=None),
]}


def _p(name, **sounds):
    shaken = name in ("shaker", "shaker_low", "cabasa", "tambourine", "sleigh")
    return Percussion(name, {k: (lib, pats) for k, (lib, *pats) in sounds.items()}, 0.7 if shaken else 0.35)


UNPITCHED = {p.name: p for p in [
    _p("shaker", down=(VCSL, _IDIO + "Shaker, Small/Mid_ShakerHighFaster_Down*"),
       up=(VCSL, _IDIO + "Shaker, Small/Mid_ShakerHighFaster_Up*"),
       hit=(VCSL, _IDIO + "Shaker, Small/Mid_Shaker_Slap*")),
    _p("shaker_low", down=(VCSL, _IDIO + "Shaker, Large/LShaker_Shake1D*"), up=(VCSL, _IDIO + "Shaker, Large/LShaker_Shake1U*")),
    _p("cabasa", hit=(VCSL, _IDIO + "Cabasa/Cabasa1_Hit*"), rub=(VCSL, _IDIO + "Cabasa/Cabasa1_Rub*")),
    _p("clap", hit=(VCSL, _IDIO + "Claps/Clap_rr*"), solo=(VCSL, _IDIO + "Claps/SoloClap*")),
    _p("cajon", low=(VCSL, _IDIO + "Cajon/Cajon_hit1*"), mid=(VCSL, _IDIO + "Cajon/Cajon_hit2*"),
       high=(VCSL, _IDIO + "Cajon/Cajon_hit3*")),
    _p("tambourine", hit=(VCSL, _IDIO + "Tambourine 1/Tamb1_Hit*"), shake=(VCSL, _IDIO + "Tambourine 1/Tamb1_Shake*"),
       roll=(VCSL, _IDIO + "Tambourine 1/Tamb1_Roll_v2*")),
    _p("woodblock", high=(VCSL, _IDIO + "Woodblock/wood_click3*"), low=(VCSL, _IDIO + "Woodblock/wood_click_*")),
    _p("claves", hit=(VCSL, _IDIO + "Claves/Claves1*")),
    _p("triangle", open=(VCSL, _IDIO + "Triangles/Triangle3_Hit_*"), mute=(VCSL, _IDIO + "Triangles/Triangle3_HitM_*")),
    _p("finger_cymbals", hit=(VCSL, _IDIO + "Finger Cymbals/*")),
    _p("cymbal", swell=(VCSL, _IDIO + "Suspended Cymbal 1/susCymb1_cresc_2s*"), hit=(VCSL, _IDIO + "Suspended Cymbal 1/susCymb1_hit_mp1*")),
    _p("hat", closed=(VCSL, _IDIO + "Hi-Hat Cymbal/HiHat_HitC*"), open=(VCSL, _IDIO + "Hi-Hat Cymbal/HiHat_HitO_*")),
    _p("sleigh", hit=(VCSL, _IDIO + "Sleigh Bells/Sleighbells_Hit*")),
    _p("guiro", hit=(VCSL, _IDIO + "Guiro/Guiro_Hit*"), long=(VCSL, _IDIO + "Guiro/Guiro_Med*")),
    _p("cowbell", hit=(VCSL, _IDIO + "Cowbells/Cowbell1_Normal*"), mute=(VCSL, _IDIO + "Cowbells/Cowbell1_Muted*")),
    _p("vibraslap", hit=(VCSL, _IDIO + "Vibraslap/Legacy/*")),
    _p("bell_tree", hit=(VCSL, _IDIO + "Bell Tree/Stroke/*")),
    _p("congas", low=(VCSL, _MEM + "Conga/Conga_HitN*"), high=(VCSL, _MEM + "Conga/Quinto_HitN*"),
       mute=(VCSL, _MEM + "Conga/Quinto_HitFM1*"), deep=(VCSL, _MEM + "Conga/Tumba_HitN*")),
    _p("bongos", high=(VCSL, _MEM + "Bongos/BongoH_Hit1*"), low=(VCSL, _MEM + "Bongos/BongoL_Hit1*")),
    _p("frame_drum", low=(VCSL, _MEM + "Frame Drum/HDrumL_Hit_*"), high=(VCSL, _MEM + "Frame Drum/HDrumS_Hit_*"),
       mute=(VCSL, _MEM + "Frame Drum/HDrumS_HitMuted*")),
    _p("snare", hit=(VCSL, _MEM + "Snare Drum, Modern 1/Snare2_HitSN*"), rim=(VCSL, _MEM + "Snare Drum, Rope Tension/RopeSnare_sidestick*"),
       roll=(VCSL, _MEM + "Snare Drum, Modern 1/Snare2_rollSN_v4*")),
    _p("kick", hit=(VCSL, _MEM + "Bass Drum 1/*")),
    _p("uke_body", tap=("uke", "samples/body-tap.flac"), chuck=("uke", "samples/chuck.wav")),
]}

ALL = {**PITCHED, **UNPITCHED}


@lru_cache(None)
def get(name):
    if name not in ALL:
        raise KeyError(f"no instrument {name}; there are: {', '.join(sorted(ALL))}")
    return ALL[name]


def report(names=None):
    """Prints what was measured, to check the maps."""
    for name in names or ALL:
        inst = get(name)
        if inst.pitched:
            for art in inst.arts:
                zones = inst.zones(art)
                lib, patterns = inst.arts[art]
                data = analyse(lib, match(lib, patterns, inst.skip), True, inst.bar, inst.sustained and art == "sus")
                cents = [m["cents"] for m in data.values()]
                bad = [f.split("/")[-1] for f, m in data.items() if m["renamed"] or not m["octave_ok"] or abs(m["cents"]) > 40]
                midis = sorted({z.midi for z in zones})
                print(f"{name:16} {art:5} {len(data):3} files  octave {next(iter(data.values()))['octaves']:+d}"
                      f"  MIDI {midis[0]}-{midis[-1]} widest gap {max(np.diff(midis), default=0):2.0f}"
                      f"  tuning {min(cents):+4.0f}..{max(cents):+4.0f}  odd: {bad[:6]}")
        else:
            print(f"{name:16} " + "  ".join(f"{s} x{len(inst.zones(s))}" for s in inst.sounds))
