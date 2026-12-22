"""shop: a tinkerer's bench in B flat. Kalimba tries things out, a bassoon comments, snaps and
a ticking woodblock keep time. Full of small gaps, so that taps and coins are heard."""

from band.score import Piece


def shop():
    p = Piece("shop", bpm=100, bars=20, key="Bb", swing=0.45, seed=21, tilt=1.0)
    p.chords("Bbmaj7 | C7 | Ebmaj7 Ebm6 | Bb6 | Bbmaj7 | C7 | Cm7 F7 | Bb6", 1)
    p.chords("Gm | D7/F# | Gm7/F | C7/E | Ebmaj7 | Dm7 G7 | Cm7 | F7sus4 F7", 9)
    p.chords("Ebmaj7 | Ebm6 | Dm7 Dbdim7 | Cm7 F7", 17)

    kalimba = p.track("kalimba", level=-6, pan=0.1, send=-17)  # dry: the room is bare here
    vib = p.track("vibraphone", level=-9)
    bassoon = p.track("bassoon", level=-8)
    clarinet = p.track("clarinet", level=-6)
    pizz = p.track("pizz", level=-12, send=-15)
    bass = p.track("bass", level=-9, drive=0.55)
    violas = p.track("violas", level=-21)
    snap = p.track("snap", "clap", level=-22, pan=-0.25, send=-19)
    block = p.track("woodblock", level=-25, send=-19)
    tap = p.track("uke body", "uke_body", level=-22, pan=0.35, send=-19)
    triangle = p.track("triangle", level=-28)
    shaker = p.track("shaker", level=-28)
    glock = p.track("glockenspiel", level=-23)

    # A: does this bit fit here? A turn, a wrong looking note, a stop. The vibraphone hums the
    # theme over the bench, the bassoon has an opinion.
    kalimba.line("""5,:.5. 1. 3:1 r:.5 2:.5 3. r | +4:.5. 3. 1:1 r:2 | 6,:.5. 1. 4:1 r:.5 2:.5 1. -6,. | 5,:1 r:3 |
                    5,:.5. 1. 3:1 r:.5 2:.5 3. r | +4:.5. +4. 6:1 r:.5 5:.5 +4. r | 4:.5. 2. 6,:1 r:.5 1:.5 7,. 2. | 1:1 r:3 |""", 1, vel=0.68)
    vib.line("r:4 | r:4 | r:4 | 3:.5 2 3:1 6:1.5 5:.5 | r:4 | r:4 | r:4 | r:4 |", 1, vel=0.6)
    bassoon.line("""r:4 | r:2.5 2:.5. 1. 6,. | r:4 | r:4 | r:4 | r:4 | r:4 | r:1 5,:.5. 6,. +6,. 7,. 1:.5 r |""", 1, vel=0.66, octave=-1)
    pizz.comp("..x...x.|..x.....", 1, 8, low="A3", high="A4", count=3, vel=0.52)
    bass.bass("1...5...|1...5.a.|1...1...|1...5.a.", 1, 4, low="G1", vel=0.62)
    bass.bass("1...5...|1...5.a.|1...1.a.|1...1.w.", 5, 4, low="G1", vel=0.62)
    snap.beat("..x...x.", 1, 8, sound="solo", vel=0.52)
    block.beat("x,o,x,o,", 1, 8, sound="high", vel=0.42)
    shaker.beat("o.o,o.o,", 5, 4, sound="down", vel=0.46)
    violas.comp("o=======", 1, 8, low="A3", high="G4", count=2, vel=0.5)
    tap.beat("......xo|........", 5, 4, sound="tap", vel=0.5)
    triangle.hit("open", 1, 1, 0.45)

    # B: a thought. The clarinet wanders while the bass climbs down the ladder.
    clarinet.line("""( 1:1.5 2:.5 3:1 ) r | ( 2:1.5 3:.5 7,:1 ) r | ( 1:1.5 2:.5 3:1 ) 5:1. | ( +4:1.5 3:.5 2:1 ) r |
                     ( 4:1.5 5:.5 6:1 ) 8:1. | ( 7:1 5 ) ( 3 +1 ) | ( 2:1 4 6 ) r | ( 5:1.5 4:.5 2:1 ) r |""", 9, vel=0.6)
    kalimba.line("""r:4 | r:3 3:.5. 6. | r:4 | r:3 2:.5. 5. | r:4 | r:4 | r:3 4:.5. 6. | r:3 4:.5. 7,. |""", 9, vel=0.6)
    kalimba.arp("..2.4.3.|..3.2...", 9, 8, low="G3", high="F4", vel=0.42)
    bassoon.line("r:4 | r:4 | r:4 | r:3 +4,:.5. 5,. | r:4 | r:4 | r:4 | r:3 7,:.5. 2. |", 9, vel=0.58, octave=-1)
    vib.comp("x.......|..x.....", 9, 8, low="A3", high="A4", count=3, vel=0.46, length=1.8, roll=0.02)
    pizz.arp("1.3.2.3.", 13, 4, low="A3", high="F5", vel=0.48)
    bass.bass("1.....5.|1.......", 9, 4, low="E1", vel=0.62)
    bass.bass("1...5...|1...1.a.|1...5...|1...1.a.", 13, 4, low="G1", vel=0.62)
    snap.beat("......x.|..x...x.", 9, 8, sound="solo", vel=0.5)
    shaker.beat("o.o,o.o,", 9, 8, sound="down", vel=0.48)
    block.beat("x...o...", 13, 4, sound="high", vel=0.4)

    # Eureka, nearly: the motif in sun and in shadow, then everyone tiptoes back to the bench.
    vib.line("6:.5 5 6:1 9:1.5 8:.5 | -6:.5 5 -6:1 9:1.5 8:.5 | r:4 | r:4 |", 17, vel=0.64)
    bassoon.line("r:4 | r:4 | r:4 | r:2 5,:.5. +4,. 5,. 7,. |", 17, vel=0.64, octave=-1)
    kalimba.line("r:2.5 1:.5 4 6 | r:2.5 2:.5 4 -6 | 5:.5. 3. 7,:1 r:.5 +4:.5 1. 6,. | 4:.5. 2. 1:1 r:2 |", 17, vel=0.64)
    glock.line("r:3 6:.5 8 | r:4 | r:4 | r:4 |", 17, vel=0.42)
    pizz.comp("..x...x.", 17, 3, low="A3", high="A4", count=3, vel=0.52)
    bass.bass("1...5...|1...1.a.|1...1.a.|1...1...", 17, 4, low="G1", vel=0.62)
    snap.beat("..x...x.|..x...x.|..x...x.|..x.....", 17, 4, sound="solo", vel=0.52)
    block.beat("x...o.o.", 17, 3, sound="high", vel=0.42)
    violas.comp("o=======", 17, 4, low="A3", high="G4", count=2, vel=0.5)
    tap.beat("....x.xo", 20, 1, sound="tap", vel=0.55)
    triangle.hit("open", 17, 1, 0.45)
    return p


PIECES = {"shop": shop}
