"""Scores audio with Audiobox Aesthetics (Meta, CC BY 4.0), a rough stand-in for ears.

    .audio-cache/listener/venv/bin/python scripts/audio/listen.py FILE...

CE enjoyment, CU usefulness, PC complexity, PQ production quality, all 1 to 10. Only
good for comparing: our versions with each other, and with other games' music. Setup:
a venv in .audio-cache/listener with torch, torchaudio (CPU) and audiobox_aesthetics
0.0.4, and model.safetensors and config.json of facebook/audiobox-aesthetics.
"""

import subprocess
import sys
from pathlib import Path

import torch
from audiobox_aesthetics.infer import AesPredictor
from audiobox_aesthetics.model.aes import AesMultiOutput

HOME = Path(__file__).resolve().parents[2] / ".audio-cache" / "listener"
RATE = 16000


def load(path):
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(RATE), "-f", "f32le", "-"],
        capture_output=True,
        check=True,
    ).stdout
    wav = torch.frombuffer(bytearray(raw), dtype=torch.float32)
    # Same loudness for all, so that louder does not win.
    return (wav * (0.1 / wav.pow(2).mean().sqrt().clamp(min=1e-6)))[None]


def main(files):
    torch.set_num_threads(4)
    # The package only knows the online copy; give it the one on disk.
    online = AesMultiOutput.from_pretrained
    AesMultiOutput.from_pretrained = lambda *_: online(str(HOME))
    ears = AesPredictor(checkpoint_pth=None, data_col="path")
    print(f"{'file':40}   CE    CU    PC    PQ")
    for file in files:
        # Ten seconds at a time, to stay small in memory.
        parts = [p for p in load(file).split(RATE * 10, dim=1) if p.shape[1] > RATE]
        parts = parts or [load(file)]
        rows = [ears.forward([{"path": p, "sample_rate": RATE}])[0] for p in parts]
        weights = [p.shape[1] for p in parts]
        mean = [
            sum(r[a] * w for r, w in zip(rows, weights)) / sum(weights)
            for a in ("CE", "CU", "PC", "PQ")
        ]
        print(f"{Path(file).name[-40:]:40}" + "".join(f"{m:6.2f}" for m in mean), flush=True)


main(sys.argv[1:])
