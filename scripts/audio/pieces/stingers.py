"""The six stingers, all in or around G major, all made from the theme's motif."""

from band.score import Piece


def st_intro():
    """Curtain up: the motif climbs and stops on the dominant, waiting for "Go!"."""
    p = Piece("st-intro", bpm=132, bars=2, key="G", loop=False, length=2.9, seed=1)
    p.chords("C A7 | D7sus4 D7")
    p.track("fiddle", level=-7).line("( 3:.5 2 ) 3:1 ( 6:1 +4:1 ) | 5:1.5 r:2.5 |", vel=0.66, cresc=0.15)
    p.track("flute", level=-6).line("r:1 5:.5. 6. 8. 6. 9. 10. | 9:1.5 r:2.5 |", vel=0.62, cresc=0.12)
    p.track("ukulele", level=-10).strum("D.dudu.u|D.......", 1, 2, vel=0.6, spread=0.016)
    p.track("bass", level=-9, drive=0.5).bass("1.5.1.a.|1=......", 1, 2, low="G1", vel=0.68)
    p.track("pizz", level=-12).arp("1.2.3.4.|3.......", 1, 2, low="G3", high="G5", vel=0.6)
    p.track("snare", level=-15).beat(",,,,oooooooxxxxx|X...............", 1, 2, vel=0.5, cresc=0.1)
    p.track("cajon", level=-13).beat("x...x...|X.......", 1, 2, sound="low", vel=0.6)
    p.track("triangle", level=-24).hit("open", 2, 1, 0.6)
    return p


def st_win():
    """First: the motif, the climb to the top, a big happy G."""
    p = Piece("st-win", bpm=144, bars=3, key="G", loop=False, length=4.4, seed=2)
    p.chords("G Em7 | C D7 | G")
    tune = "3:.5. 2. 3:1 6:1.5 5:.5. | 8:.5. 8. 9:1 ( 10:1 9 ) | 8:2 r:2 |"
    p.track("trumpet", level=-5, eq=[("high", 2300, -5, 0.7)]).line(tune, vel=0.7, cresc=0.08)
    p.track("flute", level=-6).line(tune, vel=0.68, octave=1, cresc=0.05)
    p.track("fiddle", level=-7).line("1:.5. 7,. 1:1 3:1.5 3:.5. | 6:.5. 6. 6:1 ( 7:1 7 ) | 5:2 r:2 |", vel=0.66)
    p.track("ukulele", level=-10).strum("D.duD.du|D.DuD.Du|D.......", 1, 3, vel=0.66, spread=0.012)
    p.track("bass", level=-9, drive=0.6).bass("1.5.1.w.|1.1.1.5.|1==.....", 1, 3, low="G1", vel=0.72)
    p.track("glockenspiel", level=-15).line("r:4 | r:4 | 1:.25 3 5 8 3' 5' 8' 8' r:2 |", vel=0.5, octave=1)
    p.track("cajon", level=-13).beat("x...x.o.|x.x.x.x.|X.......", 1, 3, sound="low", vel=0.62)
    p.track("snare", level=-15).beat("..x...x.|..x.xxxx|X.......", 1, 3, vel=0.58)
    p.track("clap", level=-17).beat("..x...x.|..x...x.|x.......", 1, 3, vel=0.6)
    p.track("tambourine", level=-20).beat("x.x.x.x.|x.x.x.x.", 1, 2, vel=0.5).hit("roll", 3, 1, 0.55)
    p.track("cymbal", level=-20).hit("hit", 3, 1, 0.6)
    return p


def st_podium():
    """Second and third: the same joy, a smaller band."""
    p = Piece("st-podium", bpm=138, bars=2, key="G", loop=False, length=3.3, seed=3)
    p.chords("G C D7 D7 | G")
    p.track("flute", level=-6, width=0.4).line("3:.5. 2. 3:1 ( 6:1 7 ) | 8:2.5 r:1.5 |", vel=0.7)
    p.track("clarinet", level=-8).line("1:.5. 7,. 1:1 ( 4:1 4 ) | 3:2.5 r:1.5 |", vel=0.64)
    p.track("ukulele", level=-10).strum("D.duD.Du|D.......", 1, 2, vel=0.62, spread=0.013)
    p.track("bass", level=-9, drive=0.5).bass("1.1.1.5.|1==.....", 1, 2, low="G1", vel=0.68)
    p.track("marimba", level=-12).line("r:4 | 1:.25 3 5 8 r:3 |", vel=0.56)
    p.track("cajon", level=-13).beat("x.x.x.xx|X.......", 1, 2, sound="low", vel=0.58)
    p.track("clap", level=-17).beat("..x...x.|x.......", 1, 2, vel=0.56)
    p.track("triangle", level=-24).hit("open", 2, 1, 0.55)
    return p


def st_finish():
    """Fourth to sixth: a pat on the back. Warm, upward at the end, never sad."""
    p = Piece("st-finish", bpm=138, bars=2, key="G", loop=False, length=2.9, swing=0.3, seed=4)
    p.chords("C G/B Am7 D7 | G6")
    p.track("clarinet", level=-8).line("( 3:.5 2 ) 3:1 ( 4:1 2 ) | ( 1:.5 3 ) 5:1 r:2 |", vel=0.64)
    p.track("ukulele", level=-10).strum("D.duD.du|D.......", 1, 2, vel=0.56, spread=0.016)
    p.track("bass", level=-9, drive=0.5).bass("1.1.1.1.|1==.....", 1, 2, low="G1", vel=0.62)
    p.track("marimba", level=-12).line("r:4 | r:.5 5:.25 6 8:3 |", vel=0.56)
    p.track("shaker", level=-25).beat("x,o,x,o,", 1, 1, sound="down", vel=0.5)
    p.track("cajon", level=-13).beat("x...x...|x.......", 1, 2, sound="low", vel=0.5)
    return p


def st_friend():
    """A new critter: a small wonder. Kalimba shimmer, then the motif as a shy hello."""
    p = Piece("st-friend", bpm=108, bars=2, key="G", loop=False, length=3.9, seed=5)
    p.chords("Cmaj7 Cmaj7 Cmaj7 Cm6 | Gadd9")
    p.track("recorder", level=-5).line("( 3:.5 2 ) 3:1 ( 6:1 -6 ) | 5:2 r:2 |", vel=0.62)
    p.track("kalimba", level=-11).arp("1234345656565678|................", 1, 1, low="C4", high="G5", vel=0.56, length=0.5)
    p.track("harp", level=-10).comp("x...x...|x.......", 1, 2, low="G3", high="E5", count=4, vel=0.58, length=2, roll=0.045)
    p.track("bass", level=-9, drive=0.4).bass("1=..1=..|1===....", 1, 2, low="G1", vel=0.56)
    p.track("glockenspiel", level=-15).line("r:4 | r:.5 8:.25 9 5':.5 3':2.5 |", vel=0.45)
    p.track("bell tree", "bell_tree", level=-26).hit("hit", 1, 3, 0.4)
    return p


def st_cup():
    """A cup won: the last line of the theme, sun and shadow, with the whole band."""
    p = Piece("st-cup", bpm=126, bars=3, key="G", loop=False, length=5.3, seed=6)
    p.chords("C Cm6 | G/D D7 | G")
    p.track("trumpet", level=-5, eq=[("high", 2300, -5, 0.7)]).line("8:.5. 8. 6:1 ( 8:1 4 ) | 3:.5. 5. 8:1 ( 9:1.5 7:.5 ) | 8:2.5 r:1.5 |", vel=0.7, cresc=0.1)
    p.track("fiddle", level=-7).line("6:.5. 6. 4:1 ( -6:1 2 ) | 1:.5. 3. 5:1 6 5 | 5:2.5 r:1.5 |", vel=0.68, cresc=0.1)
    p.track("flute", level=-6).line("r:2 ( 4':.5 5' -6' 8' ) | 5':1 3' ( 2':1 4' ) | 3':2.5 r:1.5 |", vel=0.64)
    p.track("cellos", level=-14).comp("x===x===|x===x===|X====...", 1, 3, low="G2", high="E4", count=2, vel=0.6)
    p.track("ukulele", level=-10).strum("D.duD.du|D.duD.DD|D.......", 1, 3, vel=0.64, spread=0.016)
    p.track("bass", level=-9, drive=0.6).bass("1.5.1.5.|1.1.1.1.|1===....", 1, 3, low="G1", vel=0.72)
    p.track("glockenspiel", level=-15).line("r:4 | r:4 | 8:.25 3' 5' 8' 5' 8' 3'' 1''' r:2 |", vel=0.5)
    p.track("snare", level=-15).beat("..x...x.ooxxxxxx|x...x...xxxxxxxX|X...............", 1, 3, vel=0.52, cresc=0.1)
    p.track("cajon", level=-13).beat("x...x...|x.x.x.x.|X.......", 1, 3, sound="low", vel=0.62)
    p.track("clap", level=-17).beat("..x...x.|..x...x.|x.......", 1, 3, vel=0.58)
    p.track("cymbal", level=-20).hit("hit", 3, 1, 0.62)
    p.track("tambourine", level=-20).beat("x.x.x.x.", 1, 2, vel=0.5).hit("roll", 3, 1, 0.55)
    return p


PIECES = {"st-intro": st_intro, "st-win": st_win, "st-podium": st_podium,
          "st-finish": st_finish, "st-friend": st_friend, "st-cup": st_cup}
