"""race-canyon: a trotting western in G with flat sevenths. Harmonica in front, strumstick,
log drum hooves, a whistling ocarina far off."""

import band.extra_west  # noqa: F401  adds the slit drum
from band.score import Piece

REEDS = [("high", 4200, -9, 0.7)]  # the bare reeds buzz above the tune


def race_canyon():
    p = Piece("race-canyon", bpm=128, bars=26, key="G", swing16=0.15, seed=8, tilt=-1.0)
    p.chords("G | F C", 1)
    p.chords("G | G | F | C | G | Em7 | Am7 D7 | G", 3)
    p.chords("Em | Bm | C | G | Am7 | A7 | D7sus4 | D7", 11)
    p.chords("Bb | F | C | G | Eb | F | C D7 | G D7", 19)

    harp = p.track("harmonica", level=-5, eq=REEDS)
    stick = p.track("strumstick", level=-9)
    whistle = p.track("ocarina", level=-13)
    flute = p.track("flute", level=-7)
    bass = p.track("bass", level=-7, drive=0.6)
    pizz = p.track("pizz", "pizz_high", level=-15, pan=-0.3)
    hooves = p.track("hooves", "slit_drum", level=-17)
    block = p.track("woodblock", level=-22)
    shaker = p.track("shaker", level=-24)
    cajon = p.track("cajon", level=-15)
    strings = p.track("violas", level=-17)

    def trot(bar, bars, vel=0.6):
        hooves.beat("x...x...x...x...", bar, bars, sound="low", vel=vel)
        hooves.beat("..xx..xx..xx..xx", bar, bars, sound="high", vel=vel - 0.1)
        block.beat("..xo..xo..xo..xo", bar, bars, sound="high", vel=vel - 0.12)
        cajon.beat("x...x...", bar, bars, sound="low", vel=vel - 0.05)
        shaker.beat("..x...x...x...x.", bar, bars, sound="down", vel=vel - 0.1)

    def fill(bar):
        hooves.beat("x...x...x..x..x.", bar, 1, sound="low", vel=0.62)
        hooves.beat("..xx..xx.xx.xx.X", bar, 1, sound="high", vel=0.54, cresc=0.12)
        cajon.beat("x...x.xx", bar, 1, sound="low", vel=0.58)

    # Top: hooves and strumstick, the motif whistled from the rim.
    whistle.line("10:.5. 9. 10:1 13:1.5 12:.5 | r:4 |", 1, vel=0.6)
    harp.line("r:4 | ( -7:1.5 6:.5 ) 4:.5. 3. 1:1 |", 1, vel=0.68)
    stick.arp("1.3.2.3.|1.3.1.3.", 1, 2, low="G3", high="D5", vel=0.66)
    bass.bass("1...l...|1...1.a.", 1, 2, low="G1", vel=0.7)
    trot(1, 2)

    # A: the harmonica rides out on a big fifth; plucked and whistled replies.
    harp.line("""1:1. 5:1.5 4:.5 3 1 | ( 3:1.5 2:.5 ) 1:1 r | -7,:1. 4:1.5 3:.5 2 -7, | ( 6,:1.5 1:.5 ) 4:1 r |
                 1:1. 5:1.5 4:.5 5 6 | ( 8:1.5 6:.5 ) 5 3 r:1 | 4:1. 6:.5 4 2:1 7, | 1:2.5 r:1.5 |""", 3, vel=0.7)
    stick.comp("..x...x.|..x.x.x.", 3, 7, low="G3", high="B4", count=3, vel=0.62, roll=0.012)
    stick.line("r:1 5,:.5. 6,. 1. 2. 3. 5. |", 10, vel=0.68)
    pizz.line("""r:4 | r:2.5 5:.5. 3. 2. | r:4 | r:2.5 6,:.5. 1. 4. | r:4 | r:2.5 3:.5. 5. 3. | r:4 | r:4 |""", 3, vel=0.62)
    bass.bass("1...l...|1...5.a.", 3, 6, low="G1", vel=0.7)
    bass.bass("1.5.1.5.|1...5.a.", 9, 2, low="G1", vel=0.7)
    trot(3, 7)
    fill(10)
    whistle.line("r:4 | r:4 | r:4 | r:4 | r:4 | r:4 | r:4 | r:2 ( 10:1 12 ) |", 3, vel=0.5)

    # B: shade under the cliffs. The flute hops, the harmonica holds below.
    flute.line("""6:.5. 6. 8:1.5 6:.5 8:1 | ( 7:1.5 5:.5 ) 3:1 r | 4:.5. 4. 6:1.5 4:.5 6:1 | ( 5:1.5 3:.5 ) 1:1 r |
                  2:.5. 2. 4:1.5 2:.5 4:1 | ( 6:1.5 5:.5 ) +4:1 r | 5:.5. 5. 8:1.5 5:.5 8:1 | 7:1 5 ( 2:.5 4 5 7 ) |""", 11, vel=0.7, octave=0)
    low = p.track("low harmonica", "harmonica", level=-12, pan=-0.15, eq=REEDS)
    low.line("""r:4 | r:2 ( 3:.5 2 7, 5, ) | r:4 | r:2 ( 5,:.5 1 3 5 ) | r:4 | r:2 ( +4:.5 2 6, 2 ) | 1:4 | 7,:3 r:1 |""", 11, vel=0.6)
    strings.comp("o=======", 11, 8, low="B3", high="A4", count=2, vel=0.55)
    stick.arp("1.3.2.3.|1.3.2.4.", 11, 8, low="D3", high="B4", vel=0.62)
    bass.bass("1...5...|1...5.a.", 11, 6, low="G1", vel=0.68)
    bass.bass("1.1.5.5.|1.1.1.3.", 17, 2, low="G1", vel=0.72)
    # The pony walks for four bars, then trots on.
    hooves.beat("x.....x.x.......", 11, 4, sound="low", vel=0.55)
    hooves.beat("....x.......x.x.", 11, 4, sound="high", vel=0.46)
    block.beat("....o.......o.o.", 11, 4, sound="high", vel=0.46)
    shaker.beat("..o...o.", 11, 4, sound="down", vel=0.5)
    trot(15, 3, 0.57)
    fill(18)

    # C: the canyon opens. The motif climbs through far-off chords, harmonica and flute as one.
    wide = """D5:.5. C5. D5:1 G5:1.5 F5:.5 | F5:1 C5 r:2 | E5:.5. D5. E5:1 A5:1.5 G5:.5 | G5:1 D5 r:2 |
              G5:.5. F5. G5:1 Bb5:1.5 G5:.5 | A5:1.5 G5:.5 F5:1 C5 | E5:.5. G5. E5:1 D5:.5. C5. A4:1 | G4:1. r:3 |"""
    harp.line(wide, 19, vel=0.76)
    flute.line("""Bb4:.5. A4. Bb4:1 D5:1.5 D5:.5 | C5:1 A4 r:2 | C5:.5. B4. C5:1 E5:1.5 E5:.5 | D5:1 B4 r:2 |
                  Eb5:.5. D5. Eb5:1 G5:1.5 Eb5:.5 | F5:1.5 Eb5:.5 C5:1 A4 | C5:.5. E5. C5:1 A4:.5. A4. F#4:1 | D4:1. r:3 |""", 19, vel=0.6)
    whistle.line("r:4 | r:2 ( C6:1.5 A5:.5 ) | r:4 | r:2 ( D6:1.5 B5:.5 ) | r:4 | r:4 | r:4 | r:2 ( D6:1.5 A5:.5 ) |", 19, vel=0.55)
    strings.comp("x=======", 19, 7, low="D4", high="C5", count=2, vel=0.6)
    stick.comp("x.xxx.xx", 19, 7, low="F3", high="B4", count=3, vel=0.6, roll=0.012)
    stick.line("1:.5. 5,. 6,. 1. r:2 |", 26, vel=0.68)
    pizz.arp("1.2.3.2.", 19, 7, low="G3", high="C5", vel=0.55)
    bass.bass("1.1.5.5.|1.1.5.a.", 19, 6, low="G1", vel=0.72)
    bass.bass("1.1.1.1.|1...1.3.", 25, 2, low="G1", vel=0.72)
    trot(19, 7, 0.64)
    fill(26)

    # Last stretch: train beat, tambourine, and violins riding high.
    snare = p.track("snare", level=-16, stretch=True)
    kick = p.track("kick", level=-12, stretch=True)
    tamb = p.track("tambourine", level=-22, stretch=True)
    chop = p.track("chop", "pizz_high", level=-15, stretch=True)
    top = p.track("violins", level=-13, stretch=True)
    for bar, bars in ((1, 9), (11, 7), (19, 7)):
        snare.beat("ooxoooxoooxoooxo", bar, bars, vel=0.52)
    for bar in (10, 18, 26):
        snare.beat("ooxoooxoxoxxxxxX", bar, 1, vel=0.52, cresc=0.14)
    kick.beat("x.x.x.x.", 1, 26, vel=0.6)
    tamb.beat("..x...x...x...x.", 1, 26, vel=0.52)
    chop.comp(".xx..xx.", 1, 26, low="G4", high="E5", count=2, vel=0.55)
    top.line("8:3 r:1 | 9:2 8 | 8:3 r:1 | 10:2 8 | 9:3 r:1 | 8:2 6 | 10:3 r:1 | 8:2 10 | 8:2 9 | 8:3 r:1 |", 1, vel=0.55)
    top.line("10:3 r:1 | 10:2 7 | 8:3 r:1 | 10:2 8 | 9:3 r:1 | 9:2 8 | 8:3 r:1 | 7:2 9 |", 11, vel=0.55)
    top.line("Bb5:3 r:1 | A5:2 F5 | C6:3 r:1 | B5:2 G5 | Bb5:3 r:1 | A5:2 C6 | G5:2 F#5 | G5:2 F#5 |", 19, vel=0.57)
    return p


PIECES = {"race-canyon": race_canyon}
