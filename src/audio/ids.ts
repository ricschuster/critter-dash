/** Every sound of docs/design/09_sound_and_music.md, by the id its file has. */

export const MUSIC_IDS = [
  "home",
  "paddock",
  "shop",
  "training",
  "race-meadow",
  "race-beach",
  "race-autumn",
  "race-canyon",
  "race-snow",
  "race-night",
  "results",
  "ending",
] as const;

export const STINGER_IDS = [
  "st-intro",
  "st-win",
  "st-podium",
  "st-finish",
  "st-friend",
  "st-cup",
] as const;

export const EFFECT_IDS = [
  // Interface
  "tap",
  "back",
  "open",
  "toggle-on",
  "toggle-off",
  "denied",
  "select",
  "buy",
  "coins",
  "equip",
  "upgrade",
  // Countdown
  "count",
  "go",
  // Race and training
  "splash",
  "whoosh",
  "whoosh-end",
  "cheer",
  "quirk-good",
  "quirk-silly",
  "swap",
  "lead",
  "boing",
  "magnet",
  "golden",
  "acorn",
  "star-1",
  "star-2",
  "star-3",
  // Movement
  "step-soft",
  "step-hard",
  "paddle",
  "flap",
  "climb",
  // Boxes
  "box-shake",
  "box-open",
  "reveal",
  "reveal-rare",
  // Critters
  "critter-fox",
  "critter-beaver",
  "critter-otter",
  "critter-hare",
  "critter-goat",
  "critter-red-panda",
  "critter-puffin",
  "critter-hedgehog",
  "critter-barn-owl",
  "critter-flying-squirrel",
  "critter-turtle",
  "critter-frog",
  "critter-koala",
  "critter-bat",
  "critter-pig",
  "critter-cougar",
  "critter-lion",
  "critter-penguin",
  "critter-monkey",
  "critter-seal",
  "critter-octopus",
  "critter-reindeer",
  "critter-easter-bunny",
  "critter-spider",
] as const;

export type MusicId = (typeof MUSIC_IDS)[number];
export type StingerId = (typeof STINGER_IDS)[number];
export type EffectId = (typeof EFFECT_IDS)[number];

export function isEffectId(id: string): id is EffectId {
  return (EFFECT_IDS as readonly string[]).includes(id);
}

/** The motif of a species; undefined for one without. */
export function critterSound(speciesId: string): EffectId | undefined {
  const id = `critter-${speciesId}`;
  return isEffectId(id) ? id : undefined;
}
