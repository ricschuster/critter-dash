/** The player profile and the questions screens ask of it. Re-exported by progress.ts. */
import { noSpecialBoxes, type SpecialBoxes } from "./boxKinds";
import { colourHex } from "./cosmetics";
import {
  findSpecies,
  STARTER_SPECIES,
  startingStats,
  TERRAINS,
} from "./critters";
import { CUPS, RACES_PER_CUP } from "./cups";
import { looksOf } from "./friendship";
import {
  findGadget,
  GADGETS,
  gadgetAtLevel,
  levelCost,
  TIER_INFO,
} from "./gadgets";
import { emptyHabitat, type Habitat } from "./habitat";
import { emptyModes, type ModesState } from "./modes/state";
import type { Records } from "./records";
import type { FestivalState } from "./season";
import { CALM, racerFor, simulateRace } from "./simulation";
import { type AlbumState, emptyAlbum } from "./tally";
import type {
  Critter,
  Gadget,
  LookId,
  RuleId,
  Team,
  Terrain,
  Track,
  Worn,
} from "./types";
import { emptyVisitor, type VisitorState } from "./visitor";

export interface OwnedCritter {
  speciesId: string;
  name: string;
  stats: Record<Terrain, number>;
  hat: string | null;
  /** The other places to wear something; left out when nothing is worn. */
  wear?: Worn;
  colour: string;
  /** Grows with every race and training run together, and never falls. */
  friendship: number;
  /** Looks of friendship that are won but not worn. */
  hidden: LookId[];
}

/** The event of the week (docs/design/11_playtest_wishes.md, F). */
export interface EventState {
  /** `weekOf` a day; 0 before the first. */
  week: number;
  /** Rounds cleared in that week, 0 to 3. */
  done: number;
}
export const EVENT_ROUNDS = 3;

export const noEvent = (): EventState => ({ week: 0, done: 0 });

/** Rounds cleared of the event of a week; a new week starts at 0. */
export const eventDone = (p: Pick<Profile, "event">, week: number): number =>
  p.event.week === week ? p.event.done : 0;

export interface Profile {
  id: string;
  name: string;
  /** Species id shown on the players screen. */
  face: string;
  /** The player's name has been offered to their critter (old saves once). */
  named: boolean;
  coins: number;
  critters: OwnedCritter[];
  /** Species id. */
  activeCritter: string;
  /** Gadget id to level. */
  gadgets: Record<string, number>;
  lastGadget: string | null;
  cosmetics: string[];
  /** What stands on each spot of the home meadow. */
  habitat: Habitat;
  /** Habitat items bought, placed or not. */
  habitatOwned: string[];
  /** Highest open cup index. */
  cup: number;
  /** Races cleared per cup, 0 to 5. */
  steps: number[];
  /** Unopened surprise boxes; `boxCount` has all kinds. */
  boxes: number;
  specialBoxes: SpecialBoxes;
  /** Gadget draws since the last one of that tier or better. */
  pity: { splash: number; sparkle: number };
  racesRun: number;
  /** Training runs since the last race. */
  warmUps: number;
  /** Of those, how many make sense in any case after a lost race. */
  practice: number;
  /** How many races were run when home last sent the player to the gadgets. */
  gadgetsAt: number;
  trophies: string[];
  seenHints: string[];
  /** Progress in the race modes beside the cups. */
  modes: ModesState;
  /** The sticker album and what it counts. */
  album: AlbumState;
  /** Best times. */
  records: Records;
  /** The visitor of the day, and the guests met. */
  visitor: VisitorState;
  /** The festival last played in; kept after it, until another starts. */
  festival: FestivalState | null;
  event: EventState;
  /** Events won: their last round, once a week at most. */
  eventsWon: number;
}

export function newCritter(speciesId: string, skill?: number): OwnedCritter {
  const species = findSpecies(speciesId);
  if (!species) throw new Error(`Unknown species ${speciesId}`);
  const stats =
    skill === undefined
      ? startingStats(species)
      : { run: skill, swim: skill, climb: skill, fly: skill };
  return {
    speciesId,
    name: species.name,
    stats,
    hat: null,
    colour: "natural",
    friendship: 0,
    hidden: [],
  };
}

export const MAX_NAME = 16;

/** Whole characters, so that no emoji or flag is cut in half. */
function characters(text: string): string[] {
  if (typeof Intl.Segmenter !== "function") return [...text];
  return Array.from(new Intl.Segmenter().segment(text), (s) => s.segment);
}

/** A name as it is kept: trimmed, not too long, never empty. */
export function cleanName(name: unknown): string {
  let kept = "";
  for (const c of characters(typeof name === "string" ? name.trim() : "")) {
    if (kept.length + c.length > MAX_NAME) break;
    kept += c;
  }
  return kept.trim() || "Player";
}

/**
 * A new player's profile: the starter species and the four sprout gadgets.
 * The starter of their face takes the typed name.
 */
export function newProfile(id: string, name: string, face: string): Profile {
  const faceId = findSpecies(face) ? face : (STARTER_SPECIES[0] as string);
  const active = STARTER_SPECIES.includes(faceId)
    ? faceId
    : (STARTER_SPECIES[0] as string);
  return {
    id,
    name,
    face: faceId,
    named: true,
    coins: 0,
    critters: STARTER_SPECIES.map((s) =>
      s === active ? { ...newCritter(s), name } : newCritter(s),
    ),
    activeCritter: active,
    gadgets: Object.fromEntries(
      GADGETS.filter((g) => g.tier === "sprout").map((g) => [g.id, 1]),
    ),
    lastGadget: null,
    cosmetics: [],
    habitat: emptyHabitat(),
    habitatOwned: [],
    cup: 0,
    steps: CUPS.map(() => 0),
    boxes: 0,
    specialBoxes: noSpecialBoxes(),
    pity: { splash: 0, sparkle: 0 },
    racesRun: 0,
    warmUps: 0,
    practice: 0,
    gadgetsAt: 0,
    trophies: [],
    seenHints: [],
    modes: emptyModes(),
    album: emptyAlbum(),
    records: {},
    visitor: emptyVisitor(),
    festival: null,
    event: noEvent(),
    eventsWon: 0,
  };
}

export function findOwned(
  p: Profile,
  speciesId: string,
): OwnedCritter | undefined {
  return p.critters.find((c) => c.speciesId === speciesId);
}

export function activeOwned(p: Profile): OwnedCritter {
  return findOwned(p, p.activeCritter) ?? (p.critters[0] as OwnedCritter);
}

/** A new name for an owned critter; a blank one changes nothing. */
export function renameCritter(
  p: Profile,
  speciesId: string,
  name: string,
): Profile {
  const owned = findOwned(p, speciesId);
  if (!owned || name.trim() === "") return p;
  const next = cleanName(name);
  if (next === owned.name) return p;
  return {
    ...p,
    critters: p.critters.map((c) => (c === owned ? { ...c, name: next } : c)),
  };
}

/** The training ceiling: that of the highest open cup. */
export function ceilingFor(p: Profile): number {
  return (CUPS[p.cup] ?? (CUPS[0] as (typeof CUPS)[number])).ceiling;
}

export function cupUnlocked(p: Profile, cupIndex: number): boolean {
  return CUPS[cupIndex] !== undefined && cupIndex <= p.cup;
}

export function cupWon(p: Profile, cupIndex: number): boolean {
  return (p.steps[cupIndex] ?? 0) >= RACES_PER_CUP;
}

export function cupsWon(p: Profile): number {
  return CUPS.filter((_, i) => cupWon(p, i)).length;
}

/** The last cup is won: the golden acorn is theirs. */
export function isChampion(p: Profile): boolean {
  return cupWon(p, CUPS.length - 1);
}

/** The next step of an open cup, or any step already cleared. */
export function raceUnlocked(
  p: Profile,
  cupIndex: number,
  raceIndex: number,
): boolean {
  return (
    cupUnlocked(p, cupIndex) &&
    Number.isInteger(raceIndex) &&
    raceIndex >= 0 &&
    raceIndex < RACES_PER_CUP &&
    raceIndex <= (p.steps[cupIndex] ?? 0)
  );
}

export interface UpgradeInfo {
  ok: boolean;
  /** "ok", or why not. */
  reason: "ok" | "coins" | "top" | "not-owned";
  level: number;
  top: number;
  /** Coins for the next level; null at the top or for a gadget not owned. */
  cost: number | null;
}

export function canUpgrade(p: Profile, id: string): UpgradeInfo {
  const g = findGadget(id);
  const level = p.gadgets[id];
  const top = g ? TIER_INFO[g.tier].topLevel : 0;
  if (!g || level === undefined)
    return { ok: false, reason: "not-owned", level: 0, top, cost: null };
  if (level >= top) return { ok: false, reason: "top", level, top, cost: null };
  const cost = levelCost(g.tier, level);
  const ok = p.coins >= cost;
  return { ok, reason: ok ? "ok" : "coins", level, top, cost };
}

/** The core critter for a race, in its colour and all it wears. */
export function toRaceCritter(p: Profile, owned: OwnedCritter): Critter {
  const critter: Critter = {
    id: `player-${p.id}-${owned.speciesId}`,
    name: owned.name,
    speciesId: owned.speciesId,
    colour: colourHex(owned.speciesId, owned.colour),
    stats: { ...owned.stats },
  };
  if (owned.hat) critter.hat = owned.hat;
  if (owned.wear) critter.wear = { ...owned.wear };
  const looks = looksOf(owned);
  if (looks.length > 0) critter.looks = looks;
  return critter;
}

/** The lowest skill of an owned critter; ties go run, swim, climb, fly. */
export function weakestSkill(p: Profile, speciesId: string): Terrain {
  const stats = (findOwned(p, speciesId) ?? activeOwned(p)).stats;
  return TERRAINS.reduce((low, t) => (stats[t] < stats[low] ? t : low));
}

/** No wobble or quirks, so gadgets compare fairly. */

function secondsSaved(
  gadget: Gadget,
  track: Track,
  critter: Critter,
  rule?: RuleId,
  team?: Team,
): number {
  const entry = { critter, gadget, lane: 0 };
  const entries = [team ? { ...entry, team } : entry];
  const input = { track, seed: 1, entries };
  const result = simulateRace(rule ? { ...input, rule } : input, CALM);
  return racerFor(result, 0).gadgetSaved;
}

/**
 * Seconds a gadget saves a middling critter on a track; higher matches better,
 * 0 means it never fires. For sorting and marking the gadget cards. In a relay
 * the team given races instead of the middling critter.
 */
export function matchScore(
  gadget: Gadget,
  track: Track,
  rule?: RuleId,
  team?: Team,
): number {
  const v = 0.6 * track.cupCeiling;
  const critter: Critter = {
    id: "reference",
    name: "Reference",
    speciesId: "fox",
    colour: "#888888",
    stats: { run: v, swim: v, climb: v, fly: v },
  };
  return secondsSaved(gadget, track, critter, rule, team);
}

/**
 * The owned gadget, at its level, that helps the active critter most here, or
 * the relay team when one is given.
 */
export function bestOwnedGadget(
  p: Profile,
  track: Track,
  rule?: RuleId,
  team?: Team,
): Gadget | null {
  const critter = toRaceCritter(p, activeOwned(p));
  let best: Gadget | null = null;
  let bestSaved = -1;
  for (const [id, level] of Object.entries(p.gadgets)) {
    const gadget = gadgetAtLevel(id, level);
    const saved = secondsSaved(gadget, track, critter, rule, team);
    if (saved > bestSaved) {
      best = gadget;
      bestSaved = saved;
    }
  }
  return best;
}
