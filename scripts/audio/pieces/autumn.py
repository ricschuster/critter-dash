"""race-autumn: a swinging woods jig in E dorian, four beats of three. Clarinet and bassoon
trade phrases; the sun comes through in G for the middle part."""

import re
from fractions import Fraction

from band.score import Piece


def jig(text):
    """Lengths in the text count eighths, three to a beat."""
    return re.sub(r":([\d.]+?)(?=[.><]*(?:\s|$))", lambda m: f":{Fraction(m[1]) / 3}", text)


def race_autumn():
    p = Piece("race-autumn", bpm=124, bars=26, key="Em", seed=6, tilt=1.0)
    p.chords("Em | Em D", 1)
    p.chords("Em | D | Em | A7 | G | D/F# | Am7 B7 | Em", 3)
    p.chords("G | D/F# | Em7 | C | G/B | Cm6 | G/D Em7 | Am7 B7", 11)
    p.chords("Em | Em/D | A/C# | C B7 | Em | D | C B7 | Em B7", 19)

    clarinet = p.track("clarinet", level=-5, pan=0.15)
    bassoon = p.track("bassoon", level=-6)
    pizz = p.track("pizz", level=-13)
    high = p.track("high pizz", "pizz_high", level=-16)
    uke = p.track("ukulele", level=-15)
    bass = p.track("bass", level=-8, drive=0.55)
    drum = p.track("frame drum", "frame_drum", level=-12)
    tamb = p.track("tambourine", level=-22)
    block = p.track("woodblock", level=-25)
    fiddle = p.track("violas", level=-18)
    glock = p.track("glockenspiel", level=-23)

    def groove(bar, bars, vel=0.6):
        drum.beat("x....ox..o..|x....ox..o.o", bar, bars, sound="low", vel=vel)
        drum.beat("...x.o...x.o|...x.o...xo.", bar, bars, sound="high", vel=vel - 0.08)
        tamb.beat("...x.....x..", bar, bars, vel=vel - 0.08)

    def fill(bar):
        drum.beat("x..x..x..x..", bar, 1, sound="low", vel=0.62)
        drum.beat(".oo.oo.xxxxX", bar, 1, sound="high", vel=0.52, cresc=0.14)

    # Top: the bassoon stamps in, clarinet with a cheeky slide.
    bassoon.line(jig("1:2. 1:1. 3:2. 1:1. 5:2. 4:1. 3:2. 1:1. | 1:2. 1:1. 3:2. 1:1. 7,:3. r:3 |"), 1, vel=0.72, octave=-1)
    clarinet.line(jig("r:12 | r:6 ( 5:1 +6 7 ) 9:2. 7:1. |"), 1, vel=0.68)
    pizz.comp("...x.o...x.o", 1, 2, low="E3", high="E4", count=2, vel=0.58)
    bass.bass("1.....5.....|1.....1..5.a", 1, 2, low="G1", vel=0.7)
    drum.beat("x....ox..o..", 1, 2, sound="low", vel=0.6)
    tamb.beat("...x.....x..", 1, 2, vel=0.55)

    # A: clarinet asks, bassoon grumbles back, clarinet asks higher, both come home.
    clarinet.line(jig("""1:2. 3:1. 5:2. 4:1. 5:2 8:1 7:2. 5:1. | 4:2. 2:1. ( 4:1 3 2 ) 7,:2. r:4 | r:12 | r:12 |
                         3:2. 5:1. 8:2. 7:1. 8:2 10:1 9:2. 8:1. | 9:2. 7:1. ( 9:1 8 7 ) 4:2. r:4 |
                         8:2. 6:1. ( 4:1 5 6 ) 5:2. 4:1. ( +7,:2 2:1 ) | 1:2. 5,:1. 1:3. r:6 |"""), 3, vel=0.7)
    bassoon.line(jig("""r:12 | r:9 7,:1. 2. 4. | 1:2. 3:1. 5:2. 4:1. 5:2 8:1 7:2. 5:1. | +6:2. 4:1. ( +6:1 5 4 ) 1:2. r:4 |
                        3:6 5:3 3 | 2:6 7,:3. r:3 | ( 1:3 6,:3 ) ( +7,:3 5, ) | 1:2. 5,:1. 1:3. r:3 5:1. +6. +7. |"""), 3, vel=0.68, octave=-1)
    pizz.comp("...x.o...x.o|...x.o...x..", 3, 7, low="E3", high="E4", count=2, vel=0.58)
    pizz.comp("...x........", 10, 1, low="E3", high="E4", count=2, vel=0.58)
    bass.bass("1.....5.....|1.....5....a", 3, 6, low="G1", vel=0.7)
    bass.bass("1..5..1..5..|1..5..1.....", 9, 2, low="G1", vel=0.7)
    high.arp("1.23.21.23.4", 7, 3, low="G4", high="D6", vel=0.5)
    groove(3, 7)
    fill(10)

    # B: sun between the trees. The motif in G, long notes over running bassoon and strings.
    clarinet.line(jig("""( 3:2 2:1 ) 3:3 ( 6:5 5:1 ) | 5:3 2:3. r:6 | ( 3:2 2:1 ) 3:3 ( 8:5 7:1 ) | 6:3 4:3. r:6 |
                         ( 5:2 6:1 ) 8:3 ( 10:5 9:1 ) | 8:3 -6:3. r:6 | 5:2. 6:1. 5:2 3:1 1:3 3 |
                         2:2. 4:1. 6:3 ( +5:2 7:1 ) 9:3 |"""), 11, vel=0.7, key="G")
    bassoon.line(jig("""r:12 | r:6 2:1. 4. 5. 7. 5. 4. | r:12 | r:6 1:1. 4. 6. 8. 6. 4. |
                        r:12 | r:6 1:1. 4. -6. 8. -6. 4. | 5:6 3 | ( 4:3 2 ) ( 3 2 ) |"""), 11, vel=0.62, octave=-1, key="G")
    fiddle.comp("o===========", 11, 8, low="B3", high="A4", count=2, vel=0.55)
    pizz.arp("1.23.21.23.2", 11, 8, low="G3", high="D5", vel=0.55)
    uke.strum("D..d.ud..d.u", 11, 8, vel=0.55, spread=0.014)
    glock.line(jig("3:2 2:1 3:3 6:6 | r:12 | 3:2 2:1 3:3 8:6 | r:12 | r:12 | r:12 | r:12 | r:12 |"), 11, vel=0.44, octave=1, key="G")
    bass.bass("1.....1..5..|1.....1....a", 11, 6, low="G1", vel=0.68)
    bass.bass("1..5..1..a..|1..5..1..3..", 17, 2, low="G1", vel=0.7)
    drum.beat("x.....o....o", 11, 4, sound="low", vel=0.56)
    tamb.beat("...x.....x..", 11, 4, vel=0.48)
    block.beat("...o.o...o.o", 11, 4, sound="high", vel=0.45)
    groove(15, 3)
    fill(18)

    # C: bar by bar, cheekier each time, over a bass that creeps down; then side by side.
    clarinet.line(jig("""8:1. 8. 8. 10:2 8:1 7:2 8:1 5:3. | r:12 | +6:1. +6. +6. 8:2 +6:1 5:2 +6:1 4:3. | r:12 |
                         ( 8:1 9 10 ) 12:3 10:2. 9:1. 8:3. | ( 9:1 8 7 ) 9:3 7:2. 5:1. 4:3. |
                         8:2. 10:1. ( 8:1 7 6 ) 5:2. 9:1. +7:3 | 8:3. r:3 ( 5:1 +6 +7 ) 5:3. |"""), 19, vel=0.74)
    bassoon.line(jig("""r:12 | 8:1. 8. 8. 10:2 8:1 5:2 4:1 3:3. | r:12 | 6:1. 6. 6. 8:2 6:1 5:2. +7,:1. 2:3. |
                        ( 3:1 4 5 ) 8:3 5:2. 4:1. 3:3. | ( 4:1 3 2 ) 4:3 2:2. 7,:1. 7,:3. |
                        6,:2. 8,:1. ( 3:1 2 1 ) +7,:2. 5,:1. +7,:3 | 1:3. r:3 5,:3. r:3 |"""), 19, vel=0.7, octave=-1)
    pizz.comp("x..x.o...x.o|x..x.o...xxx", 19, 7, low="E3", high="E4", count=2, vel=0.6)
    high.arp("1.23.21.23.4", 23, 3, low="G4", high="D6", vel=0.5)
    uke.strum("-.d..U-.d..U", 19, 7, vel=0.58)
    bass.bass("1..1..5..a..|1..1..5..a..|1..1..5..a..|1.....1....a", 19, 4, low="G1", vel=0.72)
    bass.bass("1..5..1..5..|1..5..1..a..|1..1..1..1..|1.....1..5..", 23, 4, low="G1", vel=0.72)
    block.beat("..x..x..x..x", 23, 3, sound="high", vel=0.48)
    groove(19, 7, 0.64)
    fill(26)

    # Last stretch: rolling drums and a fiddle line over the treetops.
    snare = p.track("snare", level=-14, stretch=True)
    kick = p.track("kick", level=-12, stretch=True)
    jingle = p.track("stretch tambourine", "tambourine", level=-18.5, stretch=True)
    chop = p.track("violins", level=-14, stretch=True)
    top = p.track("flute", level=-11, stretch=True)
    for bar, bars in ((1, 9), (11, 7), (19, 7)):
        snare.beat("ooxoooooxooo", bar, bars, vel=0.52)
    for bar in (10, 18, 26):
        snare.beat("ooxoooxoxxxX", bar, 1, vel=0.52, cresc=0.14)
    kick.beat("x..x..x..x..", 1, 26, vel=0.6)
    jingle.beat("o.xo.xo.xo.x", 1, 26, vel=0.5)
    chop.comp("..x..x..x.xx", 1, 26, low="B4", high="G5", count=2, vel=0.52)
    top.line(jig("8:9 r:3 | 8:6 7 | 8:9 r:3 | 9:6 7 | 8:9 r:3 | 8:6 +6 | 10:9 r:3 | 9:6 7 | 8:6 9 | 8:9 r:3 |"), 1, vel=0.52)
    top.line(jig("8:9 r:3 | 9:6 7 | 10:9 r:3 | 8:6 6 | 8:9 r:3 | 8:6 9 | 8:9 r:3 | 8:6 9 |"), 11, vel=0.52, key="G")
    top.line(jig("10:9 r:3 | 10:6 8 | 8:9 r:3 | 8:6 9 | 10:9 r:3 | 11:6 9 | 10:6 9 | 8:6 9 |"), 19, vel=0.54)
    return p


PIECES = {"race-autumn": race_autumn}
