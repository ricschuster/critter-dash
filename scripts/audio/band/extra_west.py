"""One more instrument for the canyon race, from the same CC0 library: a log drum."""

from .instruments import _IDIO, ALL, VCSL, Percussion
from .mix import DEFAULTS


class TunedDrum(Percussion):
    """A drum that rings on a clear note. measured and wanted: MIDI pitch per sound, so that
    the ring belongs to the key. It is damped soon after the stroke."""

    ring = 0.1

    def __init__(self, name, sounds, measured, wanted):
        super().__init__(name, sounds)
        self.cents = {s: 100 * (measured[s] - wanted[s]) for s in sounds}

    def zones(self, sound):
        found = super().zones(sound)
        for zone in found:
            zone.cents = self.cents[sound]
        return found


# Measured 108 and 156 Hz (a flat A2 and D#3); set to D3 and G3, higher and drier like hooves.
ALL["slit_drum"] = TunedDrum(
    "slit_drum",
    {"low": (VCSL, [_IDIO + "Slit Drum/LogDrumLo*"]), "high": (VCSL, [_IDIO + "Slit Drum/LogDrumHi*"])},
    measured={"low": 44.66, "high": 51.02},
    wanted={"low": 50, "high": 55},
)
DEFAULTS["slit_drum"] = (-0.3, -12, 90, [])
