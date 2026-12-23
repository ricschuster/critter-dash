/**
 * The save file (docs/design/06_prototype.md, "Save"). Storage is injected.
 * Loading never fails: what cannot be read is kept under a backup key.
 */
import { findGoal, tallyFromPast } from "./album";
import { noSpecialBoxes, SPECIAL_KINDS } from "./boxKinds";
import {
  findColour,
  findHat,
  findWearable,
  isCosmetic,
  NATURAL,
  SLOTS,
} from "./cosmetics";
import { findSpecies, TERRAINS } from "./critters";
import { CUPS, RACES_PER_CUP } from "./cups";
import { cleanFestival } from "./festival";
import { friendshipFromPast, LOOKS } from "./friendship";
import { findGadget, TIER_INFO } from "./gadgets";
import { cleanHabitat, findHabitatItem } from "./habitat";
import {
  cleanTeam,
  earnedFriends,
  emptyModes,
  MEDALS,
  type Medal,
  type ModesState,
} from "./modes/state";
import {
  ceilingFor,
  cleanName,
  EVENT_ROUNDS,
  findOwned,
  newCritter,
  newProfile,
  type OwnedCritter,
  type Profile,
} from "./profile";
import { cleanRecords } from "./records";
import { PRACTICE_RUNS, PRIZE_START } from "./rewards";
import { type AlbumState, emptyAlbum, RULE_IDS } from "./tally";
import type { Worn } from "./types";
import { findGuest } from "./visitor";

export const SAVE_KEY = "critter-dash-save";
export const BACKUP_KEY = "critter-dash-save-backup";
export const SAVE_VERSION = 1;
export const MAX_PROFILES = 6;
const MAX_COINS = 1_000_000;

export interface SaveData {
  version: 1;
  profiles: Profile[];
}

export interface SaveStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function emptySave(): SaveData {
  return { version: SAVE_VERSION, profiles: [] };
}

export { cleanName, MAX_NAME } from "./profile";

export function createProfile(
  name: string,
  face: string,
  id = `p${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`,
): Profile {
  return newProfile(id, cleanName(name), face);
}

type Raw = Record<string, unknown>;

const isObject = (x: unknown): x is Raw =>
  typeof x === "object" && x !== null && !Array.isArray(x);

const object = (x: unknown): Raw => (isObject(x) ? x : {});

const list = (x: unknown): unknown[] => (Array.isArray(x) ? x : []);

/** A whole number within bounds; anything that is not a number gives the low. */
const whole = (x: unknown, low: number, high: number): number =>
  typeof x === "number" && Number.isFinite(x)
    ? Math.min(high, Math.max(low, Math.floor(x)))
    : low;

const unique = (x: unknown, keep: (s: string) => boolean): string[] => [
  ...new Set(
    list(x).filter((s): s is string => typeof s === "string" && keep(s)),
  ),
];

/** Medals and stars of races whose cup is not open yet are dropped. */
function cleanModes(raw: Raw, cup: number, champion: boolean): ModesState {
  const modes = emptyModes();
  const medals = (x: unknown, open: number, base: Medal[]): Medal[] => {
    const from = list(x);
    return base.map((_, i) =>
      i < open ? (MEDALS.find((m) => m === from[i]) ?? 0) : 0,
    );
  };
  const trails = object(raw.trails);
  for (const t of TERRAINS)
    modes.trails[t] = medals(trails[t], cup + 1, modes.trails[t]);
  modes.relays = medals(raw.relays, cup, modes.relays);
  modes.streak = whole(raw.streak, 0, MAX_COINS);
  modes.bestStreak = whole(raw.bestStreak, modes.streak, MAX_COINS);
  modes.familyWins = whole(raw.familyWins, 0, MAX_COINS);
  const stars = list(raw.stars);
  modes.stars = modes.stars.map((_, i) =>
    champion ? whole(stars[i], 0, RACES_PER_CUP) : 0,
  );
  return modes;
}

/** Only what is owned, each in its own place. */
function cleanWear(raw: Raw, cosmetics: readonly string[]): { wear?: Worn } {
  const wear: Worn = {};
  for (const slot of SLOTS) {
    if (slot === "hat") continue;
    const id = raw[slot];
    if (typeof id !== "string" || !cosmetics.includes(id)) continue;
    if (findWearable(id)?.slot === slot) wear[slot] = id;
  }
  return Object.keys(wear).length > 0 ? { wear } : {};
}

/** A save from before the album starts with what its past shows. */
function cleanAlbum(raw: unknown, p: Profile): AlbumState {
  if (!isObject(raw)) return { ...emptyAlbum(), tally: tallyFromPast(p) };
  const tally = object(raw.tally);
  const perfect = object(tally.perfect);
  const times = (x: unknown) => whole(x, 0, MAX_COINS);
  const species = (s: string) => findSpecies(s) !== undefined;
  const earned = unique(raw.earned, (id) => findGoal(id) !== undefined);
  return {
    earned,
    fresh: unique(raw.fresh, (id) => earned.includes(id)),
    welcome: unique(raw.welcome, (id) => findOwned(p, id) !== undefined),
    tally: {
      runs: times(tally.runs),
      perfect: {
        run: times(perfect.run),
        swim: times(perfect.swim),
        climb: times(perfect.climb),
        fly: times(perfect.fly),
      },
      wins: times(tally.wins),
      whiskers: times(tally.whiskers),
      silly: times(tally.silly),
      boxes: times(tally.boxes),
      trained: unique(tally.trained, species),
      raced: unique(tally.raced, species),
      gadgets: unique(tally.gadgets, (id) => findGadget(id) !== undefined),
      rules: RULE_IDS.filter((r) => list(tally.rules).includes(r)),
    },
  };
}

function cleanProfile(raw: Raw, id: string): Profile {
  const base = newProfile(id, cleanName(raw.name), String(raw.face));
  const cup = whole(raw.cup, 0, CUPS.length - 1);
  const rawSteps = list(raw.steps);
  // Cups below the open one are won; cups above it are untouched.
  const steps = CUPS.map((_, i) =>
    i < cup
      ? RACES_PER_CUP
      : i > cup
        ? 0
        : whole(rawSteps[i], 0, RACES_PER_CUP),
  );
  // Only the last cup can be both open and won.
  if (cup < CUPS.length - 1 && steps[cup] === RACES_PER_CUP)
    steps[cup] = RACES_PER_CUP - 1;
  const cosmetics = unique(raw.cosmetics, isCosmetic);
  const habitatOwned = unique(
    raw.habitatOwned,
    (i) => findHabitatItem(i) !== undefined,
  );
  const top = ceilingFor({ ...base, cup });

  // Species names: the new profile's own critter carries the player's name.
  const critters = new Map<string, OwnedCritter>(
    base.critters.map((c) => [c.speciesId, newCritter(c.speciesId)]),
  );
  CUPS.forEach((c, i) => {
    if (steps[i] === RACES_PER_CUP && c.prizeSpecies)
      critters.set(c.prizeSpecies, newCritter(c.prizeSpecies));
  });
  const rawModes = object(raw.modes);
  const modes = cleanModes(
    rawModes,
    cup,
    steps[CUPS.length - 1] === RACES_PER_CUP,
  );
  // Kept if owned (the loop below), and given back if earned but missing.
  for (const id of earnedFriends(modes))
    critters.set(id, newCritter(id, Math.round(PRIZE_START * top)));
  /** Saved before there was friendship. */
  const strangers: string[] = [];
  for (const entry of list(raw.critters)) {
    const c = object(entry);
    const species = findSpecies(String(c.speciesId));
    if (!species) continue;
    const fresh = newCritter(species.id);
    const stats = object(c.stats);
    for (const t of TERRAINS)
      fresh.stats[t] =
        typeof stats[t] === "number" ? whole(stats[t], 0, top) : fresh.stats[t];
    const hat = String(c.hat);
    const colour = String(c.colour);
    if (typeof c.friendship !== "number") strangers.push(species.id);
    critters.set(species.id, {
      ...fresh,
      friendship: whole(c.friendship, 0, MAX_COINS),
      hidden: LOOKS.map((l) => l.id).filter((l) => list(c.hidden).includes(l)),
      name: typeof c.name === "string" ? cleanName(c.name) : fresh.name,
      hat: findHat(hat) && cosmetics.includes(hat) ? hat : null,
      colour:
        cosmetics.includes(colour) && findColour(colour) ? colour : NATURAL,
      ...cleanWear(object(c.wear), cosmetics),
    });
  }

  const active = String(raw.activeCritter);
  const activeCritter = critters.has(active) ? active : base.activeCritter;
  // Once: saves from before names gave the player's name to no critter.
  if (raw.named !== true) {
    const theirs = critters.get(base.face) ?? critters.get(activeCritter);
    if (theirs && theirs.name === findSpecies(theirs.speciesId)?.name)
      theirs.name = base.name;
  }

  modes.relayTeam = cleanTeam(rawModes.relayTeam, (id) => critters.has(id));

  const gadgets = { ...base.gadgets };
  for (const [gid, level] of Object.entries(object(raw.gadgets))) {
    const g = findGadget(gid);
    if (g) gadgets[gid] = whole(level, 1, TIER_INFO[g.tier].topLevel);
  }

  const specialBoxes = noSpecialBoxes();
  for (const kind of SPECIAL_KINDS)
    specialBoxes[kind] = whole(object(raw.specialBoxes)[kind], 0, 999);

  const last = String(raw.lastGadget);
  const pity = object(raw.pity);
  const cleaned: Profile = {
    ...base,
    coins: whole(raw.coins, 0, MAX_COINS),
    critters: [...critters.values()],
    activeCritter,
    gadgets,
    lastGadget: Object.hasOwn(gadgets, last) ? last : null,
    cosmetics,
    habitat: cleanHabitat(object(raw.habitat), habitatOwned),
    habitatOwned,
    cup,
    steps,
    boxes: whole(raw.boxes, 0, 999),
    specialBoxes,
    pity: {
      splash: whole(pity.splash, 0, 100),
      sparkle: whole(pity.sparkle, 0, 100),
    },
    racesRun: whole(raw.racesRun, 0, MAX_COINS),
    warmUps: whole(raw.warmUps, 0, MAX_COINS),
    // Older saves have the runs beside a skill.
    practice: whole(
      object(raw.practice).runs ?? raw.practice,
      0,
      PRACTICE_RUNS,
    ),
    gadgetsAt: whole(raw.gadgetsAt, 0, MAX_COINS),
    trophies: unique(raw.trophies, (t) => CUPS.some((c) => c.id === t)),
    seenHints: unique(raw.seenHints, (h) => h.length <= 40).slice(0, 100),
    modes,
    records: cleanRecords(object(raw.records)),
    visitor: {
      day: whole(object(raw.visitor).day, 0, MAX_COINS),
      met: unique(object(raw.visitor).met, (id) => findGuest(id) !== undefined),
    },
    festival: cleanFestival(raw.festival),
    event: {
      week: whole(object(raw.event).week, 0, MAX_COINS),
      done: whole(object(raw.event).done, 0, EVENT_ROUNDS),
    },
    eventsWon: whole(raw.eventsWon, 0, MAX_COINS),
  };
  const album = cleanAlbum(raw.album, cleaned);
  return friendshipFromPast({ ...cleaned, album }, strangers);
}

/** A save, or players in it, that could not be used. */
export interface Unread {
  /** As it was in storage. */
  text: string;
  /** Written by a newer version of the game. */
  newer: boolean;
}

/**
 * The save in storage, repaired; a fresh one when there is none to use.
 * `onUnread` is told when something had to be left behind.
 */
export function loadSave(
  storage: SaveStorage,
  onUnread?: (unread: Unread) => void,
): SaveData {
  let text: string | null = null;
  try {
    text = storage.getItem(SAVE_KEY);
  } catch {
    return emptySave();
  }
  if (text === null) return emptySave();
  const backUp = (newer = false) => {
    onUnread?.({ text, newer });
    try {
      storage.setItem(BACKUP_KEY, text);
    } catch {
      // Play goes on without the backup.
    }
  };
  try {
    const data: unknown = JSON.parse(text);
    if (
      !isObject(data) ||
      data.version !== SAVE_VERSION ||
      !Array.isArray(data.profiles)
    ) {
      backUp(
        isObject(data) &&
          typeof data.version === "number" &&
          data.version > SAVE_VERSION,
      );
      return emptySave();
    }
    const profiles: Profile[] = [];
    const ids = new Set<string>();
    for (const raw of data.profiles) {
      if (!isObject(raw) || profiles.length >= MAX_PROFILES) continue;
      let id = typeof raw.id === "string" && raw.id ? raw.id : "p";
      while (ids.has(id)) id = `${id}+`;
      ids.add(id);
      profiles.push(cleanProfile(raw, id));
    }
    if (profiles.length < data.profiles.length) backUp();
    return { version: SAVE_VERSION, profiles };
  } catch {
    backUp();
    return emptySave();
  }
}

/** False when storage refused; the game goes on either way. */
export function writeSave(storage: SaveStorage, save: SaveData): boolean {
  try {
    storage.setItem(
      SAVE_KEY,
      JSON.stringify({
        version: SAVE_VERSION,
        profiles: save.profiles.slice(0, MAX_PROFILES),
      }),
    );
    return true;
  } catch {
    return false;
  }
}
