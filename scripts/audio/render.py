# /// script
# requires-python = ">=3.12"
# dependencies = ["numpy==2.4.1", "scipy==1.17.0", "soundfile==0.13.1"]
# ///
"""Renders music: uv run scripts/audio/render.py <id ...|all>. See README.md."""

import concurrent.futures
import fcntl
import importlib
import json
import multiprocessing
import os
import subprocess
import sys
from pathlib import Path

os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")
os.environ.setdefault("OMP_NUM_THREADS", "1")

import numpy as np

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[1]
OUT = REPO / "public" / "audio" / "music"
JSON = REPO / "src" / "audio" / "music.json"
GUARD = 0.25  # seconds of the loop repeated before and after it
KBPS = (64, 40)  # piece, stretch layer: all pieces together must stay inside 7 MB
WORKERS = int(os.environ.get("WORKERS", 2))  # about 1.2 GB of memory each


def pieces():
    """{id: function that builds the piece}, from every module in pieces/."""
    sys.path.insert(0, str(HERE))
    found = {}
    for path in sorted((HERE / "pieces").glob("*.py")):
        if path.stem.startswith("_"):
            continue
        module = importlib.import_module(f"pieces.{path.stem}")
        found.update(module.PIECES)
    return found


def encode(path, x, kbps):
    raw = np.clip(x, -1, 1).astype("<f4").tobytes()
    part = path.with_suffix(".part.ogg")
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", "48000", "-ac", "2", "-i", "-",
         "-c:a", "libopus", "-b:a", f"{kbps}k", "-vbr", "constrained", "-application", "audio",
         "-map_metadata", "-1", str(part)], input=raw, check=True)
    part.replace(path)


def job(name):
    from band.mix import RATE, loudness, render

    piece = pieces()[name]()
    log = {}
    mix, extra = render(piece, log)
    OUT.mkdir(parents=True, exist_ok=True)
    if not piece.loop:
        encode(OUT / f"{name}.ogg", mix, KBPS[0])
        return name, {"duration": round(len(mix) / RATE, 4)}, log
    g = int(GUARD * RATE)
    for x, suffix, kbps in ((mix, "", KBPS[0]), (extra, "-stretch", KBPS[1])):
        if x is not None:
            encode(OUT / f"{name}{suffix}.ogg", np.concatenate([x[-g:], x, x[:g]]), kbps)
    log["lufs"] = round(float(loudness(mix)), 2)
    entry = {"bpm": piece.bpm, "loopStart": GUARD, "loopEnd": round(GUARD + len(mix) / RATE, 6),
             "stretch": extra is not None}
    return name, entry, log


def note_down(name, entry):
    """Puts one entry into music.json; safe while others render too."""
    lock = REPO / ".audio-cache" / "music.json.lock"
    lock.parent.mkdir(parents=True, exist_ok=True)
    with lock.open("w") as held:
        fcntl.flock(held, fcntl.LOCK_EX)
        data = json.loads(JSON.read_text()) if JSON.exists() else {}
        data[name] = entry
        part = lock.with_name(f"music.json.{os.getpid()}")
        part.write_text(json.dumps(dict(sorted(data.items())), indent=2) + "\n")
        part.replace(JSON)


def main(wanted):
    known = pieces()
    names = list(known) if wanted == ["all"] else wanted
    if not names or any(n not in known for n in names):
        sys.exit(f"usage: render.py <id ...|all>; ids: {', '.join(known)}")
    for n in names:
        known[n]()  # mistakes in a score show before any work is done
    context = multiprocessing.get_context("spawn")
    with concurrent.futures.ProcessPoolExecutor(min(WORKERS, len(names)), mp_context=context) as pool:
        for name, entry, log in pool.map(job, names):
            note_down(name, entry)
            stems = "  ".join(f"{k} {v:+.0f}" for k, v in log.pop("stems").items())
            print(f"{name}: {entry}\n  {log}\n  stems against the mix (LU): {stems}")


if __name__ == "__main__":
    main(sys.argv[1:])
