"""race-snow: a sleigh race in B flat. The motif rings out, flute and glockenspiel skip down
the hill, and the strings glide through G major before the band comes home."""

from band.score import Piece


def race_snow():
    p = Piece("race-snow", bpm=140, bars=28, key="Bb", seed=11, tilt=-0.5)
    p.chords("Bb | F7sus4 F7", 1)
    p.chords("Bb | C/Bb | Ebmaj7 | F7 | Bb | D7/A | Cm7 F7 | Bb D7", 3)
    p.chords("G | D/F# | Em7 | C | Am7 | Cm6 | G/D | F7", 11)
    p.chords("Bb | C/Bb | Ebmaj7 | F7 | Gm7 | Ebm6 | Bb/F | Cm7 F7", 19)
    p.chords("Gm7 C7 | F7sus4 F7", 27)

    flute = p.track("flute", level=-5)
    glock = p.track("glockenspiel", level=-14)
    violins = p.track("violins", level=-6)
    clarinet = p.track("clarinet", level=-9)
    bassoon = p.track("bassoon", level=-13)
    bass = p.track("bass", level=-9, drive=0.6)
    pizz = p.track("pizz", level=-15)
    plink = p.track("pizz high", "pizz_high", level=-16)
    violas = p.track("violas", level=-18)
    harp = p.track("harp", level=-15)
    sleigh = p.track("sleigh", level=-20)
    drum = p.track("frame drum", "frame_drum", level=-14)
    rim = p.track("rim", "snare", level=-22)
    triangle = p.track("triangle", level=-26)
    tree = p.track("bell tree", "bell_tree", level=-27)

    def groove(bar, bars, vel=0.6):
        sleigh.beat("x.o.x.o.|x.o.x.oo", bar, bars, vel=vel)
        drum.beat("x...x...|x...x.o.", bar, bars, sound="low", vel=vel)
        drum.beat("..o...o.|..o...oo", bar, bars, sound="mute", vel=vel - 0.05)
        rim.beat("..x...x.", bar, bars, sound="rim", vel=vel - 0.05)

    def fill(bar, vel=0.6):
        sleigh.beat("x.o.x.xx", bar, 1, vel=vel, cresc=0.1)
        drum.beat("x...x...x.......", bar, 1, sound="low", vel=vel)
        drum.beat("......o.o.xoxoxX", bar, 1, sound="high", vel=vel, cresc=0.12)
        rim.beat("..x.....", bar, 1, sound="rim", vel=vel - 0.05)

    # Hook: the motif at once, bells on top, then everybody runs to the start of the slope.
    flute.line("3:.5 2 3:1 6:1.5> 5:.5 | r:2 5:.5. 6. 7. 9. |", 1, vel=0.72)
    glock.line("3:.5 2 3:1 6:1.5 5:.5 | r:4 |", 1, vel=0.6, octave=1)
    clarinet.line("( 1:.5 7, ) 1:1 3:2 | 1:1. 1. ( 6,:.5 1 2 4 ) |", 1, vel=0.6)
    pizz.comp("x.x.x.x.|x.x.x...", 1, 2, low="F3", high="E4", count=3, vel=0.6)
    bassoon.bass("1...5...|1.1.1.5.", 1, 2, low="F2", vel=0.66)
    bass.bass("1...5...|1.1.1.5.", 1, 2, low="G1", vel=0.7)
    groove(1, 1)
    fill(2, 0.58)
    tree.hit("hit", 1, 1, 0.5)

    # A: skipping up the chord, then a slide over the raised fourth.
    flute.line("""1:1. 3:.5. 5. 3. 5. 8:1. | ( 9:1.5 6:.5 ) +4:1 r | 6:1. 8:.5. 6. 5. 6. 4:1. | ( 5:1.5 4:.5 ) 2:1 r |
                  1:1. 3:.5. 5. 3. 5. 8:1. | ( 10:1.5 9:.5 ) 7:1 r | ( 9:.5 8 ) 6:.5. 8. ( 7:.5 9 ) 7:.5. 5. | 8:1. 5:.5. 5. 10:1. r |""",
               3, vel=0.7)
    glock.line("""r:4 | r:3 9:.5 +11 | r:4 | r:3 9:.5 11 | r:4 | r:3 10:.5 +12 | r:4 | r:2 10:.5 +12 10:1 |""", 3, vel=0.54)
    clarinet.line("""r:4 | r:4 | ( 4:2 3 ) | ( 2:2 4:1 ) r | r:4 | r:4 | ( 2:2 4 ) | 3:1 r r:2 |""", 3, vel=0.5)
    pizz.comp("..x...x.|..x...xx", 3, 8, low="F3", high="E4", count=3, vel=0.6)
    bassoon.bass("1...5...|1...5.5.", 3, 7, low="F2", vel=0.64)
    bassoon.bass("1...1.a.", 10, 1, low="F2", vel=0.64)
    bass.bass("1...5...|1...5.a.", 3, 7, low="G1", vel=0.7)
    bass.bass("1.5.1.3.", 10, 1, low="G1", vel=0.7)
    groove(3, 7)
    fill(10)
    triangle.hit("open", 3, 1, 0.5).hit("open", 7, 1, 0.5)
    harp.arp("........12345678", 10, 1, low="A3", high="C6", vel=0.6)

    # B: open ice. Long string notes in G, flute and bells twirl in the gaps.
    violins.line("""( 3:2 5:1 8 ) | ( 7:1.5 8:.5 5:2 ) | ( 6:2 8:1 10 ) | ( 9:1.5 8:.5 5:1 ) r |
                    ( 4:1 6 8 9 ) | ( 8:1.5 9:.5 -6:2 ) | ( 5:1 8 10:1.5 9:.5 ) | ( C6:1.5 Bb5:.5 A5:1 ) r |""",
                 11, vel=0.7, key="G")
    flute.line("""r:4 | r:2.5 9:.5. 10. 12. | r:4 | r:2.5 8:.5. 10. 12. | r:4 | r:2.5 8:.5. 9. -13. | r:4 | r:3 F5:.5. A5. |""",
               11, vel=0.58, key="G")
    glock.line("""r:4 | r:4 | 3':.5 2' 3':1 6':1.5 5':.5 | r:4 | r:4 | r:4 | r:2 8:.5 10 12:1 | r:4 |""", 11, vel=0.52, key="G")
    violas.comp("o=======", 11, 8, low="D3", high="D4", count=2, vel=0.55)
    pizz.arp("1...3...|1...2.3.", 11, 4, low="G3", high="C5", vel=0.54)
    pizz.arp("1.323.32|1.324.32", 15, 4, low="G3", high="C5", vel=0.6)
    harp.arp("1.3.5.3.", 11, 8, low="G3", high="D6", vel=0.5)
    bassoon.bass("1..1=.5.|1..1=.a.", 11, 8, low="F2", vel=0.6)
    bass.bass("1..1=.5.|1..1=.5.", 11, 4, low="G1", vel=0.7)
    bass.bass("1.5.8.5.|1.5.8.5.|1.1.1.1.|1.1.3.5.", 15, 4, low="F1", vel=0.7)
    sleigh.beat("x...x...", 11, 4, vel=0.56)
    sleigh.beat("x.o.x.o.|x.o.x.oo", 15, 3, vel=0.6)
    drum.beat("x.....o.|x..o....", 11, 4, sound="low", vel=0.58)
    drum.beat("x...x...|x...x.o.", 15, 3, sound="low", vel=0.6)
    rim.beat("....x...", 11, 4, sound="rim", vel=0.55)
    rim.beat("..x...x.", 15, 3, sound="rim", vel=0.55)
    fill(18, 0.62)
    triangle.hit("open", 11, 1, 0.55).hit("open", 15, 1, 0.5)
    tree.hit("hit", 11, 1, 0.5)

    # A again with more sparkle; the motif turns up in the shade of G minor.
    flute.line("""1:1. 3:.5. 5. 3. 5. 8:1. | ( 9:1.5 6:.5 ) +4:1 ( 5:.5 6 ) | ( 7:.5 6 ) 8. 6. 5. 6. 4:1. | ( 5:1.5 4:.5 ) 2:.5. 4. 5. 6. |
                  3:.5 2 3:1 6:1.5> 5:.5 | ( 8:1.5 9:.5 ) -6:1 r | ( 5:.5 6 5 3 ) 5:1. 8. | 9:.5. 6. 4. 6. 9:1. 7. |""", 19, vel=0.72)
    glock.line("""8:1 r r:2 | r:3 9:.5 +11 | 8:1 r r:2 | r:3 9:.5 11 | 3':.5 2' 3':1 6':1.5 5':.5 | r:4 | r:2 10:1 8 | r:4 |""", 19, vel=0.54)
    clarinet.line("""( 3:2 5 ) | ( +4:2 2:1 ) r | ( 4:2 3 ) | ( 2:1 4 ) 6,:.5. 1. 2. 4. |
                     ( 1:.5 7, ) 1:1 ( 3:1.5 2:.5 ) | ( 1:2 -6, ) | ( 3:2 1 ) | ( 2:2 4 ) |""", 19, vel=0.56)
    plink.arp(".2.3.4.3|.3.4.5.4", 19, 8, low="F4", high="D6", vel=0.55)
    pizz.comp("..x...x.|..x...xx", 19, 8, low="F3", high="E4", count=3, vel=0.6)
    bassoon.bass("1.5.1.5.|1.5.1.3.", 19, 8, low="F2", vel=0.62)
    bass.bass("1.5.8.5.|1.5.8.a.", 19, 4, low="F1", vel=0.72)
    bass.bass("1.5.8.5.|1.5.8.5.|1.1.1.a.|1.5.1.a.", 23, 4, low="F1", vel=0.72)
    groove(19, 7, 0.64)
    fill(26, 0.6)
    triangle.hit("open", 19, 1, 0.55).hit("open", 23, 1, 0.5)

    # Tag: a last hop, one breath, and round again.
    flute.line("8:1. 10. 9:.5. 8. 6. +4. | 5:1. r r:2 |", 27, vel=0.7)
    glock.line("r:4 | r:1 5:.5 8 9 11 12:1 |", 27, vel=0.54)
    clarinet.line("3:1. 5. +4:1. 2. | 1:1. r ( 6,:.5 1 2 4 ) |", 27, vel=0.6)
    plink.arp("1.2.3.4.", 27, 1, low="F4", high="D6", vel=0.55)
    pizz.comp("x.x.x.x.|x...x.xx", 27, 2, low="F3", high="E4", count=3, vel=0.62)
    bassoon.bass("1.5.1.5.|1...1.a.", 27, 2, low="F2", vel=0.66)
    bass.bass("1.5.1.a.|1...1.a.", 27, 2, low="G1", vel=0.72)
    groove(27, 1, 0.62)
    fill(28, 0.64)

    # The last stretch: galloping snare, kick, tambourine and a bright line on top.
    snare = p.track("snare", level=-14, stretch=True)
    kick = p.track("kick", level=-13, stretch=True)
    tamb = p.track("tambourine", level=-20, stretch=True)
    high = p.track("piccolo", level=-13, stretch=True)
    drive = p.track("fiddles", "violins", level=-14, stretch=True)
    for bar, bars in ((1, 2), (3, 8), (11, 8), (19, 8), (27, 2)):
        snare.beat("o.xoo.xo|o.xoo.xxo.xoo.xo", bar, bars - 1, vel=0.52)
        snare.beat("o.xoo.xoxxxxX..." if bar == 27 else "o.xoo.xoo.xxxoxX", bar + bars - 1, 1, vel=0.54, cresc=0.14)
        kick.beat("x.x.x.x.", bar, bars, vel=0.6)
        tamb.beat("..x...x.", bar, bars, vel=0.52)
    drive.comp("..x.x.xx|x.x...xx", 1, 28, low="A4", high="F5", count=2, vel=0.5)
    high.line("10:2 8 | 8:2 9:1. 9. |", 1, vel=0.5)
    high.line("""10:1. r 10. 8. | 9:2 +11:1 r | 10:1. r 10. 8. | 9:1 7 9 r | 10:1. r 10. 12. | 10:2 9:1 r | 8:2 9 | 10:1. 8. 10:1 r |""",
              3, vel=0.5)
    high.line("5':2 r | 5':1 4' 2':2 | 5':2 r | 4':1 3' 8:2 | 9:2 11 | 8:2 -13 | 10:2 8 | A5:1 C6 Eb6 r |", 11, vel=0.48, key="G")
    high.line("""10:1. r 10. 8. | 9:2 +11:1 r | 10:1. r 10. 8. | 9:1 7 9 r | 10:2 8 | 8:2 9:2 | 10:1 8 10 12 | 11:2 9 |""",
              19, vel=0.5)
    high.line("10:1. 8. 9:1. 8. | 8:1 r 9 11 |", 27, vel=0.52)
    return p


PIECES = {"race-snow": race_snow}
