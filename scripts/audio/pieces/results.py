"""results: feet up after the race, in D. A low flute takes the theme late and lazily, the
clarinet strolls through the middle. Content for the first and for the last."""

from band.score import Piece


def results():
    p = Piece("results", bpm=96, bars=18, key="D", swing=0.6, seed=22, tilt=1.0)
    p.chords("Dmaj7 | B7 | Em7 | A7sus4 A7 | Dmaj7 | D7 | G Gm6 | D/A A7 D6 D6", 1)
    p.chords("Gmaj7 | F#m7 | Em7 A7 | Dmaj7 D7 | Gmaj7 | Gm6 | D/F# B7 | Em7 A7sus4", 9)
    p.chords("Gmaj7 Gm6 | Dmaj7 A7sus4", 17)

    flute = p.track("flute", level=-5)
    clarinet = p.track("clarinet", level=-6)
    uke = p.track("ukulele", level=-10)
    vib = p.track("vibraphone", level=-15)
    bass = p.track("bass", level=-9, drive=0.5)
    violas = p.track("violas", level=-20)
    marimba = p.track("marimba", level=-15)
    brush = p.track("brush", "shaker_low", level=-24)
    rim = p.track("rim", "snare", level=-27)
    drum = p.track("frame drum", "frame_drum", level=-20)
    glock = p.track("glockenspiel", level=-24)

    # A: the theme, half a beat late, as if from a hammock.
    flute.line("""r:.5 ( 3 2 3 ) ( 6:1.5 5:.5 ) | ( 5:1.5 3:.5 ) r:2 | r:.5 ( 4 3 4 ) ( 8:1.5 7:.5 ) | ( 6:1 5 ) r:2 |
                  r:.5 ( 3 2 3 ) ( 6:1.5 5:.5 ) | ( 5:1 8:1.5 ) r:1.5 | r:.5 ( 8 6 8 ) ( 4:1.5 3:.5 ) | ( 3:1 2 ) 1:1.5 r:.5 |""", 1, vel=0.62)
    clarinet.line("""r:4 | r:2 ( +1:.5 3 5:1 ) | r:4 | r:2 ( 4:.5 3 2:1 ) | ( 1:2 3 ) | r:2.5 ( 1:.5 3 5 ) | ( 4:2 2 ) | r:4 |""", 1, vel=0.5, octave=-1)
    uke.pick("3.21.4(21).|3.2142.1", 1, 4, vel=0.54)
    uke.strum("D..u.udu|D..uD.u.", 5, 4, vel=0.5, spread=0.017)
    bass.bass("1..5....|1..5..a.", 1, 6, low="G1", vel=0.6)
    bass.bass("1...1.a.|1.1.1...", 7, 2, low="G1", vel=0.6)
    marimba.line("r:4 | r:4 | r:4 | r:4 | r:4 | r:4 | r:4 | r:2.5 5,:.5 1 3 |", 1, vel=0.5, octave=1)
    vib.comp("o.......", 1, 8, low="A3", high="A4", count=3, vel=0.5, length=3.5, roll=0.02)
    brush.beat("o.xoo.xo", 1, 8, sound="down", vel=0.48)
    rim.beat("......x.", 5, 4, sound="rim", vel=0.42)
    drum.beat("x..o....|x..o..o.", 5, 4, sound="low", vel=0.48)

    # B: a stroll home. The clarinet tells how it went, the flute nods.
    clarinet.line("""( 6:1.5 7:.5 9:1 ) 8 | ( 7:1.5 5:.5 3:1 ) r | ( 4:1.5 5:.5 ) ( 6:1 5 ) | 3:3 r:1 |
                     ( 6:1.5 7:.5 9:1 ) 10 | ( 9:1.5 8:.5 -6:1 ) r | ( 5:1 8 ) ( 6 5 ) | ( 4:1 6 5:1.5 ) r:.5 |""", 9, vel=0.6)
    flute.line("""r:4 | r:3 ( 5:.5 7 ) | r:4 | r:1.5 ( 5:.5 6 7 8:1 ) | r:4 | r:3 ( 8:.5 9 ) | r:4 | r:4 |""", 9, vel=0.5)
    uke.strum("D..uD.du|D..u.udu", 9, 8, vel=0.52, spread=0.016)
    bass.bass("1..5..8.|1..5..a.|1...1.a.|1...1.a.", 9, 4, low="G1", vel=0.62)
    bass.bass("1..5..8.|1..5..a.|1...1.a.|1...1.a.", 13, 4, low="G1", vel=0.62)
    violas.comp("o=======", 9, 8, low="A3", high="G4", count=2, vel=0.52)
    marimba.arp("..2.3.4.|..4.3.2.", 9, 8, low="D4", high="A5", vel=0.44)
    brush.beat("o.xoo.xo", 9, 8, sound="down", vel=0.5)
    rim.beat("..x...x.", 9, 8, sound="rim", vel=0.42)
    drum.beat("x..o..o.|x..o....", 9, 8, sound="low", vel=0.5)
    glock.line("r:4 | r:4 | r:4 | r:4 | r:3 6:.5 7 | r:4 | r:4 | r:4 |", 9, vel=0.4, octave=1)

    # Tag: the motif drifts by once more.
    flute.line("( 6:.5 5 6:1 ) ( 9:1.5 8:.5 ) | ( 5:1.5 3:.5 ) r:2 |", 17, vel=0.54)
    clarinet.line("r:4 | r:2 ( 5,:1 6,:.5 ) r |", 17, vel=0.46)
    uke.pick("3.21.4(21).", 17, 1, vel=0.52)
    uke.strum("D...d...", 18, 1, vel=0.44, spread=0.03)
    bass.bass("1...1.a.|1...1...", 17, 2, low="G1", vel=0.58)
    vib.comp("o...o...", 17, 2, low="A3", high="A4", count=3, vel=0.5, length=2, roll=0.02)
    brush.beat("o.xoo.xo|o.x.....", 17, 2, sound="down", vel=0.46)
    return p


PIECES = {"results": results}
