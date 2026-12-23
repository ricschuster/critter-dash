"""CC0 source recordings for the effects: pinned, downloaded once into .audio-cache/."""

import hashlib
import subprocess
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
CACHE = ROOT / ".audio-cache" / "effects"

GITHUB = "https://raw.githubusercontent.com/sgossner"
REPOS = {
    "vsco": f"{GITHUB}/VSCO-2-CE/440300901dfe9275fd84e0b7763af1f8443ae62e",
    "vcsl": f"{GITHUB}/VCSL/c1ea7bcc3c7309650ab0da9d15c9cd1fbc4a4c7e",
}

# Short names for the long folder names of the two instrument libraries.
FOLDERS = {
    "recorder": "vcsl:Aerophones/Edge-blown Aerophones/Baroque Alto Recorder/SusVib",
    "ocarina": "vcsl:Aerophones/Edge-blown Aerophones/Ocarina, Small/Sustain",
    "big-ocarina": "vcsl:Aerophones/Edge-blown Aerophones/Ocarina, Typical/Sustains/Sus",
    "soprano": "vcsl:Aerophones/Edge-blown Aerophones/Baroque Soprano Recorder/Sustain",
    "harmonica": "vcsl:Aerophones/Free Aerophones/Harmonica-Hohner-Special20-C/Sustains/Normal",
    "sax": "vcsl:Aerophones/Reed Aerophones/Tenor Saxophone/Non-Vibrato",
    "harp": "vcsl:Chordophones/Composite Chordophones/Concert Harp",
    "kalimba": "vcsl:Idiophones/Plucked Idiophones/Kalimba, Tanzania",
    "belltree": "vcsl:Idiophones/Struck Idiophones/Bell Tree/Stroke",
    "cajon": "vcsl:Idiophones/Struck Idiophones/Cajon",
    "claps": "vcsl:Idiophones/Struck Idiophones/Claps",
    "glock": "vcsl:Idiophones/Struck Idiophones/Glockenspiel",
    "guiro-legacy": "vcsl:Idiophones/Struck Idiophones/Guiro/Legacy",
    "marimba": "vcsl:Idiophones/Struck Idiophones/Marimba",
    "marktree": "vcsl:Idiophones/Struck Idiophones/Mark Trees/Legacy",
    "shaker": "vcsl:Idiophones/Struck Idiophones/Shaker, Small",
    "sleigh": "vcsl:Idiophones/Struck Idiophones/Sleigh Bells",
    "tamb": "vcsl:Idiophones/Struck Idiophones/Tambourine 1",
    "woodblock": "vcsl:Idiophones/Struck Idiophones/Woodblock",
    "xylo": "vcsl:Idiophones/Struck Idiophones/Xylophone/Medium Mallets",
    "bongos": "vcsl:Membranophones/Struck Membranophones/Bongos",
    "frame": "vcsl:Membranophones/Struck Membranophones/Frame Drum",
    "trumpet": "vsco:Brass/Trumpet/harmonM-sus",
    "trumpet-open": "vsco:Brass/Trumpet/sus",
    "trombone": "vsco:Brass/Tenor Trombone/sus",
    "violin": "vsco:Strings/Solo Violin/Arco Vib",
    "violin-pizz": "vsco:Strings/Solo Violin/Pizz",
    "cellos": "vsco:Strings/Cello Section/susvib",
    "piccolo": "vsco:Woodwinds/Piccolo/Sus",
    "clarinet": "vsco:Woodwinds/Clarinet/susLong",
    "oboe-vib": "vsco:Woodwinds/Oboe/Vib",
    "bassoon": "vsco:Woodwinds/Bassoon/sus",
    "flute": "vsco:Woodwinds/Flute/susNV",
}

# OpenGameArt packs. Each page states CC0; see ASSET_LICENCES.md for page and author.
OGA = "https://opengameart.org/sites/default/files"
PACKS = {
    "water": "water-splash-slime-sfx.zip",
    "woodmetal": "100-CC0-wood-metal-SFX.zip",
    "sfx1": "100-CC0-SFX_0.zip",
    "sfx2": "sfx_100_v2.zip",
    "steps": "Fantozzi-footsteps.7z",
    "swishes": "swishes.zip",
    "rpg": "rpg_sound_pack.zip",
    "applause": "applause-clapping-church-crowd-immersive.wav",
}


def _download(url: str, to: Path) -> None:
    to.parent.mkdir(parents=True, exist_ok=True)
    part = to.with_name(to.name + ".part")
    request = urllib.request.Request(url, headers={"User-Agent": "sample-fetch/1.0"})
    with urllib.request.urlopen(request, timeout=120) as reply:
        part.write_bytes(reply.read())
    part.rename(to)


def _pack(name: str) -> Path:
    """Folder of an unpacked OpenGameArt pack."""
    archive = PACKS[name]
    file = CACHE / "packs" / archive
    if not file.exists():
        _download(f"{OGA}/{archive}", file)
    if file.suffix == ".wav":
        return file.parent
    out = CACHE / "x" / file.stem
    if not out.exists():
        out.mkdir(parents=True)
        subprocess.run(["7z", "x", "-y", "-bso0", "-bd", f"-o{out}", str(file)], check=True)
    return out


def path_of(ref: str) -> Path:
    """Local file of `<folder>/<name>`, from a library folder or a pack."""
    group, name = ref.split("/", 1)
    if group in PACKS:
        found = [p for p in _pack(group).rglob(name + ".*") if not p.name.startswith("._")]
        found = [p for p in found if p.suffix in (".flac", ".wav", ".ogg")]
        if not found:
            raise FileNotFoundError(ref)
        return sorted(found)[0]
    repo, folder = FOLDERS[group].split(":", 1)
    remote = f"{folder}/{name}.wav"
    local = CACHE / "lib" / (hashlib.sha1(f"{repo}/{remote}".encode()).hexdigest()[:10] + ".wav")
    if not local.exists():
        _download(f"{REPOS[repo]}/{urllib.parse.quote(remote)}", local)
    return local
