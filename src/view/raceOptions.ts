/**
 * URL options for the race view (docs/design/04_race_slice.md, "Race view").
 * Pure: no DOM access, takes a query string or URLSearchParams.
 */

import { findWearable } from "../core/cosmetics";
import { findSpecies, M1_CRITTERS, SPECIES, TERRAINS } from "../core/critters";
import { CUPS, PLAYER_LANE } from "../core/cups";
import { dressRivals } from "../core/festivalHats";
import { findGadget, PUFF_FLOATIES } from "../core/gadgets";
import { EVENTS, raceInput } from "../core/modes";
import { STAR_CUPS } from "../core/modes/stars";
import { newCritter, newProfile } from "../core/profile";
import type { FestivalId } from "../core/season";
import { sectionType } from "../core/sections";
import { TRACKS } from "../core/tracks";
import type { Critter, Entry, RaceInput, Team, Track } from "../core/types";
import { FAMILY_COLOURS } from "./family";
import { at } from "./trackPath";

export type CamMode = "chase" | "side" | "start";

export interface RaceOptions {
  trackId: string;
  critterId: string;
  gadget: boolean;
  /** Your gadget, from `?gadget=<id>`; Puff Floaties when left out. */
  gadgetId?: string;
  /** Your critter is one of this species, from `?species=<id>`. */
  species?: string;
  /** Null means a random seed per race. */
  seed: number | null;
  /** Skip the first tap. */
  auto: boolean;
  /** Freeze the race clock at this many seconds (review only). */
  at: number | null;
  /** Review cameras; "chase" is the game. */
  cam: CamMode;
  /** `?relay`: every lane is a made-up team. */
  relay?: boolean;
  /** `?family=<n>`: this many made-up players, 2 to 6. */
  family?: number;
  /** `?wear=red-cape.beanie,backpack`: what the lanes wear, in turn. */
  wear?: readonly (readonly string[])[];
  /** `?event=<id>&round=<1 to 3>`: a race of an event, by a player of cup 3. */
  event?: { week: number; round: number };
  /** The festival of the day; the caller looks at the calendar. */
  festival?: FestivalId | null;
}

/** What `?track=<id>` finds: the test tracks and those of all cups. */
const REVIEW_TRACKS: readonly Track[] = [
  ...TRACKS,
  ...[...CUPS, ...STAR_CUPS].flatMap((c) => c.races.map((r) => r.track)),
];

export const DEFAULT_TRACK_ID = "meadow-mix";
export const DEFAULT_CRITTER_ID = "bodo";

export function parseRaceOptions(
  search: string | URLSearchParams,
): RaceOptions {
  const p = typeof search === "string" ? new URLSearchParams(search) : search;

  const trackId = REVIEW_TRACKS.some((t) => t.id === p.get("track"))
    ? (p.get("track") as string)
    : DEFAULT_TRACK_ID;
  const critterId = M1_CRITTERS.some((c) => c.id === p.get("critter"))
    ? (p.get("critter") as string)
    : DEFAULT_CRITTER_ID;

  const seedRaw = p.get("seed");
  const seed =
    seedRaw !== null && /^-?\d+$/.test(seedRaw) ? Number(seedRaw) : null;

  const atRaw = p.get("at");
  const atNum =
    atRaw !== null && atRaw.trim() !== "" ? Number(atRaw) : Number.NaN;
  const atSec = Number.isFinite(atNum) && atNum >= 0 ? atNum : null;

  const camRaw = p.get("cam");
  const cam: CamMode =
    camRaw === "side" || camRaw === "start" ? camRaw : "chase";

  const gadgetId = findGadget(p.get("gadget") ?? "")?.id;
  const species = findSpecies(p.get("species") ?? "")?.id;
  const autoRaw = p.get("auto");
  const relayRaw = p.get("relay");
  const familyRaw = Number(p.get("family"));
  const family =
    Number.isInteger(familyRaw) && familyRaw >= 2 && familyRaw <= 6
      ? familyRaw
      : null;
  const week = EVENTS.findIndex((e) => e.id === p.get("event"));
  const round = Math.min(
    3,
    Math.max(1, Math.floor(Number(p.get("round")) || 1)),
  );
  const wear = p
    .get("wear")
    ?.split(",")
    .map((set) => set.split("."));
  return {
    trackId,
    critterId,
    gadget: p.get("gadget") !== "0",
    ...(gadgetId ? { gadgetId } : {}),
    ...(species ? { species } : {}),
    seed,
    auto: autoRaw !== null && autoRaw !== "0" && autoRaw !== "false",
    at: atSec,
    cam,
    ...(relayRaw !== null && relayRaw !== "0" ? { relay: true } : {}),
    ...(family ? { family } : {}),
    ...(wear ? { wear } : {}),
    ...(week < 0 ? {} : { event: { week, round: round - 1 } }),
  };
}

export function randomSeed(): number {
  return Math.floor(Math.random() * 1_000_000);
}

export function trackFor(opts: RaceOptions): Track {
  return REVIEW_TRACKS.find((t) => t.id === opts.trackId) ?? at(TRACKS, 0);
}

/** Your critter always races in the fourth lane (owner ruling). */
export const YOUR_LANE = PLAYER_LANE;

export function yourLane(_opts?: RaceOptions): number {
  return YOUR_LANE;
}

/**
 * The critter for each lane: yours at index YOUR_LANE, the others in
 * M1_CRITTERS list order in the remaining lanes.
 */
export function laneOrder(critterId: string): readonly Critter[] {
  const others = M1_CRITTERS.filter((c) => c.id !== critterId);
  const mine =
    M1_CRITTERS.find((c) => c.id === critterId) ?? at(M1_CRITTERS, 0);
  const rest = others.filter((c) => c.id !== mine.id);
  return [...rest.slice(0, YOUR_LANE), mine, ...rest.slice(YOUR_LANE)];
}

export function raceCritters(
  critterId: string = DEFAULT_CRITTER_ID,
): readonly Critter[] {
  return laneOrder(critterId);
}

/** Lanes of the made-up family, the first of them yours, then the closest. */
const FAMILY_LANES = [YOUR_LANE, 2, 4, 1, 5, 0];
const FAMILY_NAMES = ["Mia", "Papa", "Juno", "Grandma", "Theo", "Mum"];

/** The made-up players of `?family=<n>`; none without it. */
export function reviewPlayers(
  opts: RaceOptions,
): { lane: number; name: string; colour: string }[] {
  return FAMILY_NAMES.slice(0, opts.family ?? 0).map((name, i) => ({
    lane: FAMILY_LANES[i] as number,
    name,
    colour: FAMILY_COLOURS[i] as string,
  }));
}

/**
 * A made-up relay team: the lane's critter takes the leg it likes best, and
 * three other species the rest. Yours wear hats, to see them follow.
 */
function reviewTeam(critter: Critter, lane: number, hats: boolean): Team {
  const own = findSpecies(critter.speciesId)?.strong ?? "run";
  const others = SPECIES.filter((s) => s.id !== critter.speciesId);
  const friends = TERRAINS.map((t, i): Critter => {
    if (t === own) return critter;
    const s = at(others, (lane * 3 + i) % others.length);
    return {
      id: s.id,
      name: s.name,
      speciesId: s.id,
      colour: s.colour,
      stats: critter.stats,
    };
  });
  const hatted = friends.map((c, i) =>
    hats ? { ...c, hat: at(["party-hat", "beanie", "crown"], i % 3) } : c,
  );
  const [run, swim, climb, fly] = hatted as [
    Critter,
    Critter,
    Critter,
    Critter,
  ];
  return { run, swim, climb, fly };
}

/** A critter with things on, by their ids; unknown ones are left out. */
export function wearing(critter: Critter, ids: readonly string[]): Critter {
  let out = critter;
  for (const id of ids) {
    const slot = findWearable(id)?.slot;
    if (slot === "hat") out = { ...out, hat: id };
    else if (slot) out = { ...out, wear: { ...out.wear, [slot]: id } };
  }
  return out;
}

/**
 * All six racers in lanes 0 to 5; only your critter carries the gadget (and in
 * a family race the other players' too).
 */
export function buildRaceInput(opts: RaceOptions, seed: number): RaceInput {
  if (opts.event) {
    const speciesId =
      opts.species ??
      (laneOrder(opts.critterId)[YOUR_LANE] as Critter).speciesId;
    const p = {
      ...newProfile("review", "You", speciesId),
      cup: 2,
      steps: [5, 5, 2, 0, 0, 0],
      critters: [newCritter(speciesId, 32)],
      activeCritter: speciesId,
    };
    const gadget = findGadget(opts.gadgetId ?? "") ?? PUFF_FLOATIES;
    return raceInput(p, { mode: "event", ...opts.event }, gadget, seed);
  }
  const mine = yourLane(opts);
  const gadget = findGadget(opts.gadgetId ?? "") ?? PUFF_FLOATIES;
  const track = trackFor(opts);
  const first = sectionType(at(track.sections, 0).kind).terrain;
  const players = new Set([mine, ...reviewPlayers(opts).map((p) => p.lane)]);
  const mySpecies = findSpecies(opts.species ?? "");
  const entries = laneOrder(opts.critterId).map((known, lane): Entry => {
    const sets = opts.wear;
    const plain =
      mySpecies && lane === mine
        ? { ...known, speciesId: mySpecies.id, colour: mySpecies.colour }
        : known;
    const critter = sets ? wearing(plain, at(sets, lane % sets.length)) : plain;
    const carried = opts.gadget && players.has(lane) ? gadget : null;
    if (!opts.relay) return { critter, lane, gadget: carried };
    const team = reviewTeam(critter, lane, lane === mine);
    return { critter: team[first], team, lane, gadget: carried };
  });
  const dressed = dressRivals(entries, opts.festival ?? null, [...players]);
  return { track, seed, entries: dressed };
}
