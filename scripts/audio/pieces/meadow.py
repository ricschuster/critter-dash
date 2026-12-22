"""race-meadow: a village-green dash in G. The theme at full tilt on fiddle and flute."""

from band.score import Piece

from . import _theme as T

G = "G"


def race_meadow():
    p = Piece("race-meadow", bpm=138, bars=32, key=G, seed=2)
    p.chords(T.chords("A", G), 1).chords(T.chords("A", G), 9).chords(T.chords("B", G), 17)
    p.chords("G | C | G/B | D7 | Em | C Cm6 | G/D E7 | Am7 D7", 25)

    fiddle = p.track("fiddle", level=-5)
    flute = p.track("flute", level=-6)
    uke = p.track("ukulele", level=-11)
    bass = p.track("bass", level=-8, drive=0.6)
    marimba = p.track("marimba", level=-16)
    pizz = p.track("pizz", level=-17)
    glock = p.track("glockenspiel", level=-20)
    cajon = p.track("cajon", level=-12)
    shaker = p.track("shaker", level=-23)
    clap = p.track("clap", level=-18)
    triangle = p.track("triangle", level=-25)

    def groove(bar, bars, vel=0.6):
        cajon.beat("x...x.o.|x..ox...", bar, bars, sound="low", vel=vel)
        cajon.beat("..x...x.|..x...xo", bar, bars, sound="high", vel=vel - 0.04)
        shaker.beat("x,o,x,o,x,o,x,o,", bar, bars, sound="down", vel=vel - 0.1)

    def fill(bar, vel=0.6):
        cajon.beat("x...x...x..x..x.", bar, 1, sound="low", vel=vel)
        cajon.beat("..x...x.o.xo.xxX", bar, 1, sound="high", vel=vel, cresc=0.12)
        shaker.beat("x,o,x,o,x,o,xoxo", bar, 1, sound="down", vel=vel - 0.08)

    # A: straight in, fiddle on the theme, flute answers in the gaps.
    fiddle.line(T.A, 1, vel=0.72)
    flute.line("""3:.5. 2. 3:1. 6:1.5 5:.5. | r:2 3:.5. 5. 6. 5. | r:4 | r:2 9:.5. 8. 7. 5. |
                  r:4 | r:2 8:.5. 9. 10. 8. | r:4 | r:2 5:.5. 6. 7. 5. |""", 1, vel=0.6)
    uke.strum("D.duxudu|D.duxuDu", 1, 8, vel=0.62)
    bass.bass("1...5...|1...5.a.|1...5.a.|1...5.5.", 1, 4, low="G1", vel=0.7)
    bass.bass("1...5...|1...3.a.|1...1.5.|1.1.1...", 5, 4, low="G1", vel=0.7)
    pizz.comp("..x...x.", 1, 8, low="G3", high="E4", count=2, vel=0.55)
    groove(1, 7)
    fill(8)
    triangle.hit("open", 1, 1, 0.6).hit("open", 5, 1, 0.5)
    glock.line("3:.5 2 3:1 6:1.5 5:.5 |", 1, vel=0.5, octave=1)

    # A again: flute runs the tune, fiddle takes the answers and a held line.
    flute.line(T.A_RUN, 9, vel=0.72)
    fiddle.line("""r:4 | r:2 ( +1:.25 3 5 6 ) 5:.5. 3. | r:4 | r:2 ( 5:.25 6 7 8 ) 9:.5. 7. |
                   ( 1:2 3 ) | r:4 | 6:2 -6 | r:2 5:.5. 5. 6. 7. |""", 9, vel=0.62)
    uke.strum("D.duxudu|D.duxuDu", 9, 7, vel=0.62)
    uke.strum("D.D.D.uu", 16, 1, vel=0.64)
    bass.bass("1.5.8.5.|1.3.5.a.|1.5.8.5.|1.5.3.5.", 9, 4, low="G1", vel=0.7)
    bass.bass("1.5.8.5.|1.3.5.a.|1.5.1.5.|1.1.1.w.", 13, 4, low="G1", vel=0.7)
    marimba.arp("1.32.3.2|.3.2.34.", 9, 7, low="G4", high="E6", vel=0.5)
    groove(9, 7, 0.62)
    fill(16, 0.62)
    clap.beat("..x...x.", 9, 7, sound="hit", vel=0.55)
    triangle.hit("open", 9, 1, 0.55)

    # B: broader. Long notes on the fiddle, plucked strings, bass in two; builds again.
    fiddle.line(T.B, 17, vel=0.7)
    flute.line("""r:2 ( 3':.5 1' 7 6 ) | r:3 7:.5. +5. | r:2 ( 3':.5 1' 7 6 ) | r:3 +4':.5. 2'. |
                  6:1. r 6:1. r | -6:1. r -6:1. r | 5:2 +1' | ( 4':1 3' 2' 7 ) |""", 17, vel=0.55)
    uke.strum("D...D.du|D...D.uu", 17, 4, vel=0.55, spread=0.014)
    uke.strum("D.dud.du", 21, 4, vel=0.58)
    bass.bass("1..1=.5.|1..1=.a.", 17, 4, low="G1", vel=0.68)
    bass.bass("1.5.8.5.|1.5.8.5.|1.1.1.a.|1.1.1.1.", 21, 4, low="G1", vel=0.7)
    pizz.arp("1.232.32|1.324.32", 17, 8, low="G3", high="E5", vel=0.55)
    glock.line("r:4 | r:4 | r:4 | r:4 | 4:.5 5 6:1 8 6 | 4:.5 5 -6:1 8:2 | r:4 | r:4 |", 17, vel=0.46, octave=1)
    cajon.beat("x.....o.|x..o..o.", 17, 4, sound="low", vel=0.55)
    cajon.beat("....x...", 17, 4, sound="mid", vel=0.52)
    shaker.beat("x.o.x.o.x.o.x.o,", 17, 4, sound="down", vel=0.5)
    groove(21, 3, 0.6)
    fill(24, 0.64)

    # C: hoedown. The fiddle saws, the flute calls the motif, claps join; the last two bars
    # drive back into the top.
    fiddle.line("""1:.5. 5,:.25 6, 1:.5. 2. 3. 5. 3. 1. | 1:.5. 6,:.25 1 4:.5. 6. 8. 6. 4. 1. |
                   3:.5. 2:.25 3 5:.5. 6. 5. 3. 2. 1. | 2:.5. 4. 6. 4. 7,:.5. 2. 4. 2. |""", 25, vel=0.66, arc=0.06)
    flute.line("r:4 | r:4 | r:4 | r:4 | ( 6:.5 5 ) 6:1 ( 10:1.5 9:.5 ) | ( 8:1 6 ) 8 -6 | ( 5:.5 6 5 3 ) +8:2 | ( 8:1 6 ) r:2 |", 25, vel=0.7)
    fiddle.line("""3:.5. 6,. 1. 3. 6. 3. 1. 6,. | 4:.5. 1. 4. 6. -6. 4. 2. 4. | 3:1 5 3 +1 |
                   r:2 ( 5,:.25 6, 7, 1 ) ( 2 3 4 +4 ) |""", 29, vel=0.6, arc=0.04)
    marimba.line("5:1. r:3 | 6:1. r:1 8:.5. 6. r:1 | 5:1. r:3 | 4:.5. 6. 7. 9. r:2 |", 25, vel=0.55)
    marimba.arp("1.2.3.2.", 29, 4, low="G4", high="E6", vel=0.5)
    uke.strum("D.xuD.xu|D.xudxDu", 25, 7, vel=0.62)
    uke.strum("DuDuD...", 32, 1, vel=0.62)
    bass.bass("1.l.1.l.|1.l.1.l.|1.l.1.a.|1.l.1.3.", 25, 4, low="G1", vel=0.7)
    bass.bass("1.l.1.w.|1.1.1.1.|1.1.1.a.|1.1.1...", 29, 4, low="G1", vel=0.72)
    groove(25, 7, 0.62)
    cajon.beat("x...x...x...", 32, 1, sound="low", vel=0.62)
    cajon.beat("..x...x.x.xxX...", 32, 1, sound="high", vel=0.62, cresc=0.1)
    clap.beat("..x...x.|..x...xx", 25, 6, sound="hit", vel=0.58)
    triangle.hit("open", 25, 1, 0.55).hit("open", 29, 1, 0.5)

    # The last stretch: snare train, tambourine, kick, and a bright line above the tune.
    snare = p.track("snare", level=-16, stretch=True)
    tamb = p.track("tambourine", level=-21, stretch=True)
    kick = p.track("kick", level=-15, stretch=True)
    high = p.track("piccolo", level=-14, stretch=True)
    strings = p.track("violins", level=-16, pan=-0.3, stretch=True)
    for bar in (1, 9, 17, 25):
        snare.beat("ooxooox,ooxoooxo", bar, 7, vel=0.52)
        snare.beat("ooxooox,xoxoxxxX", bar + 7, 1, vel=0.54, cresc=0.14)
        tamb.beat("o.x.o.x.o.x.o.xo", bar, 8, vel=0.5, sound="hit")
        kick.beat("x.x.x.x.", bar, 8, vel=0.6)
    strings.comp("x.xx.xx.|x.xx.xxx", 1, 32, low="B4", high="G5", count=2, vel=0.5)
    top_a = """5:1 r 5:1 3 | r:2 +1:.5 3 5:1 | 6:1 r 6:1 5 | r:2 7:.5 6 5:1 |
               5:1 r 5:1 3 | r:2 -7:.5 8 9:1 | 8:1 6 8 9 | 8:1 7 8:2 |"""
    high.line(top_a, 1, vel=0.55, octave=0)
    high.line(top_a, 9, vel=0.55, octave=0)
    high.line("8:2 6 | 7:2 +5 | 8:2 6 | 6:2 +4 | 6:2 8 | -6:2 8 | 7:2 5 | 6:2 7 |", 17, vel=0.5, octave=0)
    high.line("5:1. 3. 5:2 | 6:1. 4. 6:2 | 5:1. 3. 5:2 | 6:1 4 7 9 | 8:2 6 | 8:2 9 | 8:2 7 | 8:2 r |", 25, vel=0.52, octave=0)
    return p


PIECES = {"race-meadow": race_meadow}
