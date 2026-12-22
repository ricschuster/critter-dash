# /// script
# requires-python = ">=3.12"
# dependencies = ["numpy==2.4.1", "scipy==1.17.0", "soundfile==0.13.1"]
# ///
"""Lists the instruments with their measured ranges and tuning: uv run instruments.py [name ...]"""

import sys

from band.instruments import report

report(sys.argv[1:] or None)
