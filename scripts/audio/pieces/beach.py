"""race-beach: sunny calypso in D. The marimba skips along, a small trumpet answers and then
gets its own chorus."""

from band.score import Piece

TOP = "10:.5. 9. 10:1 13:1.5 12:.5 | 13:.5. 11. r 13 12. 9. 7:1 |"
A = """10:.5. 10. r 9 10. r 12:1 | 11:.5. 10. r 8 6:1 r | 9:.5. 9. r 8 9. r 11:1 | 10:.5. 9. r 7 5:1 r |
       10:.5. 10. r 9 10. r 12:1 | 13:.5. 12. r 10 +8:1 r | 9:.5. 11. r 13 12. 9. 7. 5. | 8:1. 5:.5. 8:1 r:1.5 |"""


def race_beach():
    p = Piece("race-beach", bpm=136, bars=26, key="D", swing16=0.2, seed=3)
    p.chords("D | G A7", 1)
    p.chords("D | D B7 | Em7 | A7 | D | F#m7 B7 | Em7 A7 | D D7", 3)
    p.chords("G | Gm6 | D/F# | B7 | Em7 | E7 | A7sus4 | A7", 11)
    p.chords("D | D/C# | Bm7 | F#m7 | G | D/F# | Em7 A7 | D A7", 19)

    marimba = p.track("marimba", level=-4, pan=0.1)
    trumpet = p.track("trumpet", level=-7)
    mute = p.track("muted trumpet", "trumpet_mute", level=-11)
    uke = p.track("ukulele", level=-10)
    bass = p.track("bass", level=-7, drive=0.6)
    under = p.track("low marimba", "marimba", level=-15, pan=-0.35)
    congas = p.track("congas", level=-12)
    shaker = p.track("shaker", level=-23)
    claves = p.track("claves", level=-25)
    glock = p.track("glockenspiel", level=-21)
    guiro = p.track("guiro", level=-25)

    def groove(bar, bars, vel=0.6):
        congas.beat("..o.x...|..o.x..o", bar, bars, sound="mute", vel=vel - 0.04)
        congas.beat("......xx|...x..xx", bar, bars, sound="low", vel=vel)
        congas.beat("x.......|x.......", bar, bars, sound="deep", vel=vel - 0.05)
        shaker.beat("o,x,o,x,o,x,o,x,", bar, bars, sound="down", vel=vel - 0.08)

    def fill(bar):
        congas.beat("x...x.......x.x.", bar, 1, sound="low", vel=0.6)
        congas.beat("..x...x.xxxx....", bar, 1, sound="high", vel=0.56, cresc=0.1)
        shaker.beat("o,x,o,x,o,x,o,x,", bar, 1, sound="down", vel=0.52)

    # Top: the theme's motif, everybody together over stopped chords.
    marimba.line(TOP, 1, vel=0.74)
    trumpet.line(TOP, 1, vel=0.6, octave=-1)
    glock.line("10:.5 9 10:1 13:1.5 12:.5 | r:4 |", 1, vel=0.5, octave=1)
    uke.strum("D-u-D..-|D-u-D-uu", 1, 2, vel=0.62)
    bass.bass("1.1.1...|1.5.1.3.", 1, 2, low="G1", vel=0.7)
    congas.beat("x..x..x.", 1, 1, sound="low", vel=0.6)
    shaker.beat("o,x,o,x,o,x,o,x,", 1, 2, sound="down", vel=0.52)
    congas.beat("x.x.....", 2, 1, sound="low", vel=0.6)
    congas.beat("....xxxX", 2, 1, sound="high", vel=0.56)

    # A: marimba tune, muted trumpet in the gaps; it joins in from the fifth bar.
    marimba.line(A, 3, vel=0.7)
    mute.line("r:4 | r:3 +8,:.5. 10,. | r:4 | r:3 5:.5. 7. | ( 10,:2 12, ) | 10,:1.5 r:2.5 | r:4 | r:2.5 5:.5. 8. 10. |", 3, vel=0.6)
    uke.strum("-u.u.u.U|-u.u.udu", 3, 8, vel=0.62)
    bass.bass("1..3..5.|1..5..a.|1..3..5.|1..5..a.", 3, 4, low="G1", vel=0.7)
    bass.bass("1..3..5.|1.5.1.a.|1.5.1.5.|1..5.3a.", 7, 4, low="G1", vel=0.7)
    groove(3, 7)
    fill(10)
    claves.beat("x..x..x...x.x...", 7, 4, vel=0.5)

    # B: the trumpet opens up and sings; the marimba ripples below.
    trumpet.line("""( 11:1.5 10:.5 ) 8:1 6 | ( 9:1.5 8:.5 ) -6:1.5 r:.5 | ( 8:1.5 10:.5 ) 12:1 10 | ( 12:1 10:.5 ) +8:1.5 r:1 |
                    ( 9:1.5 11:.5 ) 13:1 11 | ( 13:1.5 12:.5 ) +11:1.5 r:.5 | 12:.5. 12. r 11 9. 8. 9:1 | r:4 |""", 11, vel=0.62)
    under.arp("1.3.2.4.|.3.2.34.", 11, 7, low="D4", high="D5", vel=0.55)
    marimba.line("""r:4 | r:2.5 -6:.5. 9. 11. | r:4 | r:2.5 6:.5. +8. 11. | r:4 | r:2.5 9:.5. +11. 13. | r:4 |
                    9:.5. r 7. r 5:.5. 6. 7. 9. |""", 11, vel=0.68)
    uke.strum("D..u.udu|D..u.uDu", 11, 6, vel=0.58)
    uke.strum("D-uuD-uu|D-u-D...", 17, 2, vel=0.62)
    bass.bass("1..5.35.|1..5..a.", 11, 6, low="G1", vel=0.7)
    bass.bass("1.1.5.5.|1.3.5...", 17, 2, low="G1", vel=0.72)
    # Hand drums hold back for four bars, so that the trumpet has the beach to itself.
    congas.beat("x.....x.|x..x....", 11, 4, sound="low", vel=0.52)
    shaker.beat("o.x.o.x.", 11, 4, sound="down", vel=0.5)
    groove(15, 3, 0.6)
    guiro.beat("x...x.x.", 11, 7, vel=0.5)
    fill(18)

    # C: the motif over a bass that walks down; trumpet and marimba swap bars.
    marimba.line("""10:.5. 9. 10:1 13:1.5 12:.5 | ( 12:1 10 ) r:2 | 10:.5. 9. 10:1 13:1.5 12:.5 | 10:1 7 r:2 |
                    8:.5. 8. r 11 10. r 8:1 | 10:.5. 10. r 12 10:1 8 | 9:.5. 9. r 11 9. 7. 6. 5. | 8:1. r:.5 5. 7:1 r |""", 19, vel=0.74)
    trumpet.line("""r:4 | r:2 5:.5. 8. 7. 5. | r:4 | r:2 3:.5. 5. 7. 5. | ( 6:2 8 ) | 5:3.5 r:.5 |
                    ( 4:2 5 ) | 3:1. r:3 |""", 19, vel=0.6)
    glock.line("10:.5 9 10:1 13:1.5 12:.5 | r:4 | 10:.5 9 10:1 13:1.5 12:.5 | r:4 | r:4 | r:4 | r:4 | r:4 |", 19, vel=0.46, octave=1)
    under.comp("..x..x..", 23, 3, low="A3", high="A4", count=2, vel=0.55)
    uke.strum("-u.u.u.U|-u.uDudu", 19, 7, vel=0.64)
    uke.strum("D-u-D-..", 26, 1, vel=0.62)
    bass.bass("1..3.5a.|1..5..a.|1..3.5a.|1..5..a.", 19, 4, low="G1", vel=0.72)
    bass.bass("1.3.5.a.|1.5.1.w.|1.5.1.5.|1..11.3.", 23, 4, low="G1", vel=0.72)
    groove(19, 7, 0.62)
    fill(26)
    claves.beat("x..x..x...x.x...", 19, 7, vel=0.5)

    # Last stretch: a carnival crew behind the band and a flute held above the tune.
    snare = p.track("snare", level=-15, stretch=True)
    kick = p.track("kick", level=-12, stretch=True)
    bell = p.track("cowbell", level=-21, stretch=True)
    tamb = p.track("tambourine", level=-18.5, stretch=True)
    chop = p.track("high pizz", "pizz_high", level=-14, stretch=True)
    flute = p.track("flute", level=-11, stretch=True)
    snare.beat("..oxo.o...oxo.xo", 1, 26, vel=0.55)
    kick.beat("x.x.x.x.", 1, 26, vel=0.6)
    bell.beat("x.xx.x.x|x.x.xx.x", 1, 26, vel=0.5)
    tamb.beat("..x...x.", 1, 26, vel=0.52)
    for bar in (10, 18, 26):
        snare.beat("........xoxoxxxX", bar, 1, vel=0.5, cresc=0.12)
    chop.comp(".x.x.x.x", 1, 26, low="A4", high="G5", count=2, vel=0.55)
    flute.line("""12:2 r | 11:2 9 | 12:3 r:1 | 10:2 12 | 11:3 r:1 | 11:2 9 | 12:3 r:1 | 10:2 12 | 11:2 9 | 10:2 r |""", 1, vel=0.52)
    flute.line("""13:3 r:1 | 11:2 -13 | 12:3 r:1 | 10:3 r:1 | 13:3 r:1 | 13:2 +11 | 12:2 11 | 9:2 11 |""", 11, vel=0.52)
    flute.line("""10:3 r:1 | 12:2 10 | 13:3 r:1 | 12:2 10 | 13:2 11 | 12:2 10 | 11:2 9 | 10:2 r |""", 19, vel=0.54)
    return p


PIECES = {"race-beach": race_beach}
