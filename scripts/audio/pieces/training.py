"""training: bouncy and light. Stays on the C major pentatonic and low to middle, so that
the pickup notes ring clear above it."""

from band.score import Piece


def training():
    p = Piece("training", bpm=120, bars=24, key="C", swing16=0.25, seed=5)
    p.chords("C | Am7 | Dm7 | G7sus4 | C | Am7 | Dm7 G7sus4 | C6", 1)
    p.chords("F | C/E | Dm7 | G7sus4 | F | Em7 | Dm7 | G7sus4 G", 9)
    p.chords("C | F69 | C/E | G7sus4 | Am7 | F | Dm7 G7sus4 | C6 G7sus4", 17)

    marimba = p.track("marimba", level=-6, pan=0.02, eq=[("peak", 330, -7, 0.7), ("peak", 900, 6, 0.6)])
    uke = p.track("ukulele", level=-11, eq=[("peak", 340, -4, 0.8)])
    bass = p.track("bass", level=-8, drive=0.55)
    clarinet = p.track("clarinet", level=-7)
    pizz = p.track("pizz", level=-14)
    clap = p.track("clap", level=-16)
    cajon = p.track("cajon", level=-15)
    shaker = p.track("shaker", level=-25)
    block = p.track("woodblock", level=-23)
    tap = p.track("uke body", "uke_body", level=-22, pan=0.3)

    # A: the marimba hops, claps answer in the gaps.
    hop = """3:.5. 3. 5:.5 3:1 2:.5 1:1 | 6,:.5. 1. 2:1 r:2 | 2:.5. 2. 3:.5 2:1 1:.5 6,:1 | 5,:1 2 r:2 |
             3:.5. 3. 5:.5 3:1 2:.5 1:1 | 6:.5. 5. 3:1 r:2 | 5:.5 3 2:1 6,:.5 1 2:1 | 1:1 5, 1 r |"""
    marimba.line(hop, 1, vel=0.68)
    shine = p.track("high marimba", "marimba", level=-9, pan=0.3)  # small speakers need it
    shine.line(hop, 1, vel=0.55, octave=1)
    uke.strum("..du..du|..du.xDu", 1, 8, vel=0.55)
    bass.bass("1..1..5.|1..1..5.|1..1..5.|1..1..3.", 1, 4, low="A1", vel=0.66)
    bass.bass("1..1..5.|1..1..5.|1..11..5|1.5.1...", 5, 4, low="A1", vel=0.66)
    clap.beat("........|.....xx.|........|.....x.x", 1, 8, vel=0.58)
    cajon.beat("x..o..o.|x..o..o.", 1, 8, sound="low", vel=0.52)
    cajon.beat("..o...x.", 5, 4, sound="high", vel=0.45)
    shaker.beat("o,o,o,o,o,o,o,o,", 5, 4, sound="down", vel=0.5)

    # B: the clarinet strolls over plucked strings; the marimba only ticks along.
    clarinet.line("""( 6:1.5 5:.5 3:1 ) 2 | 3:3 r:1 | ( 2:1.5 3:.5 5:1 ) 6 | 5:3 r:1 |
                     ( 6:1.5 5:.5 3:1 ) 1 | ( 2:1 3 ) 5:2 | ( 6:1 5 ) ( 3 2 ) | 2:1 5, r:2 |""", 9, vel=0.62)
    marimba.line("r:4 | r:2 5,:.5. 1. 3. 5. | r:4 | r:2 2:.5. 5,. 1. 2. | r:4 | r:4 | r:4 | r:2 5,:.5. 6,. 1. 2. |", 9, vel=0.56)
    pizz.arp("1.2.3.2.|1.3.2.3.", 9, 8, low="G3", high="E5", vel=0.55)
    uke.strum("D..u.ud.", 9, 8, vel=0.5, spread=0.014)
    bass.bass("1...5.5.|1...5.a.", 9, 7, low="A1", vel=0.64)
    bass.bass("1.1.3.5.", 16, 1, low="A1", vel=0.66)
    cajon.beat("x.....o.|x..o....", 9, 8, sound="low", vel=0.5)
    shaker.beat("o,x,o,x,o,x,o,x,", 9, 7, sound="down", vel=0.46)
    block.beat("..x...x.|..x..x..", 13, 3, sound="high", vel=0.45)
    tap.beat("....x.xx", 16, 1, sound="tap", vel=0.6)

    # C: a wink at the theme, split between marimba and clarinet, then the band walks home.
    wink = """3:.5 2 3:1 6:1.5 5:.5 | r:4 | 3:.5 2 3:1 5:1.5 2:.5 | r:4 |
                    3:.5. 1. 3. 5. 6. 5. 3. 1. | 6,:.5. 1. 2. 3. 5:1 3 | 2:.5. 3. 2. 1. 5,:1 2 | 1:1 r:3 |"""
    marimba.line(wink, 17, vel=0.68)
    shine.line(wink, 17, vel=0.55, octave=1)
    clarinet.line("r:4 | ( 5:1 3 ) 1:1. r | r:4 | ( 2:1 1 ) 5,:1. r | 5:3 r:1 | 6:3 r:1 | 2:2 1 | 1:1 r:3 |", 17, vel=0.55)
    uke.strum("D.duxudu", 17, 7, vel=0.55)
    uke.strum("D.x...xx", 24, 1, vel=0.55)
    bass.bass("1.5.1.5.|1.5.1.a.|1.5.1.5.|1.5.1.3.", 17, 4, low="A1", vel=0.66)
    bass.bass("1.5.8.5.|1.3.5.a.|1.5.1.5.|1...1.a.", 21, 4, low="A1", vel=0.66)
    pizz.comp("..x...x.", 21, 3, low="G3", high="E4", count=2, vel=0.5)
    clap.beat("..x...x.", 17, 7, vel=0.52)
    clap.beat(".....xx.", 24, 1, vel=0.58)
    cajon.beat("x..o..o.|x.o...o.", 17, 7, sound="low", vel=0.55)
    cajon.beat("x.......", 24, 1, sound="low", vel=0.55)
    shaker.beat("o,x,o,x,o,x,o,x,", 17, 7, sound="down", vel=0.5)
    block.beat("x..x..x.", 24, 1, sound="high", vel=0.45)
    return p


PIECES = {"training": training}
