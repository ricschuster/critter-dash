/**
 * Every piece, stinger and effect at the levels of the game, dev server only
 * (not in the build): http://localhost:5173/dev/audio.html
 * It uses the game's mixer, so the two switches here are the saved ones too.
 */
import { play, preloadEffects } from "../src/audio/effects";
import { EFFECT_IDS, MUSIC_IDS, STINGER_IDS } from "../src/audio/ids";
import { setSoundSettings, unlock } from "../src/audio/mixer";
import {
  playMusic,
  playStinger,
  setMusicDip,
  setStretch,
  stopMusic,
  stopStinger,
} from "../src/audio/music";

const page = document.getElementById("page") as HTMLElement;

const heading = (text: string) => {
  const h = document.createElement("h2");
  h.textContent = text;
  page.append(h);
};
const button = (text: string, act: (b: HTMLButtonElement) => void) => {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = text;
  b.addEventListener("click", () => act(b));
  page.append(b);
  return b;
};
const flip = (text: string, set: (on: boolean) => void) =>
  button(text, (b) => set(b.classList.toggle("on")));

let stretch = false;
const pieces: HTMLButtonElement[] = [];
const mark = (on?: HTMLButtonElement) => {
  for (const b of pieces) b.classList.toggle("on", b === on);
};

window.addEventListener("pointerup", unlock);
preloadEffects();
setSoundSettings({ music: true, sounds: true });

heading("Music");
for (const id of MUSIC_IDS)
  pieces.push(
    button(id, (b) => {
      unlock();
      mark(b);
      playMusic(id);
      setStretch(stretch);
    }),
  );
button("stop", () => {
  mark();
  stopMusic();
});
flip("stretch (race pieces)", (on) => {
  stretch = on;
  setStretch(on);
});
flip("paused (dip)", setMusicDip);

heading("Stingers (over the music, which ducks)");
for (const id of STINGER_IDS)
  button(id, () => {
    unlock();
    playStinger(id);
  });
button("stop stinger", () => stopStinger());

heading("Effects (variants take turns)");
for (const id of EFFECT_IDS)
  button(id, () => {
    unlock();
    play(id);
  });
