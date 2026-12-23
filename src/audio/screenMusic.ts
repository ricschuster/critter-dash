/** Which piece a screen plays (docs/design/09_sound_and_music.md, "Music"). */
import type { Screen, ScreenId } from "../app/screen";
import type { MusicId } from "./ids";

/** Null for the race, which starts its own piece at "Go!". */
const MUSIC: Record<ScreenId, MusicId | null> = {
  players: "home",
  home: "home",
  settings: "home",
  album: "home",
  festival: "home",
  races: "paddock",
  cups: "paddock",
  trails: "paddock",
  relays: "paddock",
  event: "paddock",
  setup: "paddock",
  gadgets: "shop",
  shop: "shop",
  box: "shop",
  train: "training",
  race: null,
  results: "results",
  ending: "ending",
};

export function musicFor(screen: Pick<Screen, "id">): MusicId | null {
  return MUSIC[screen.id];
}
