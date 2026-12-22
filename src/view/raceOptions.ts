/**
 * URL options for the race view (docs/design/04_race_slice.md, "Race view").
 * Pure: no DOM access, takes a query string or URLSearchParams.
 */
import { M1_CRITTERS } from "../core/critters";
import { PLAYER_LANE } from "../core/cups";
import { findGadget, PUFF_FLOATIES } from "../core/gadgets";
import { TRACKS } from "../core/tracks";
import type { Critter, RaceInput, Track } from "../core/types";
import { at } from "./trackPath";

export type CamMode = "chase" | "side" | "start";

export interface RaceOptions {
  trackId: string;
  critterId: string;
  gadget: boolean;
  /** Your gadget, from `?gadget=<id>`; Puff Floaties when left out. */
  gadgetId?: string;
  /** Null means a random seed per race. */
  seed: number | null;
  /** Skip the first tap. */
  auto: boolean;
  /** Freeze the race clock at this many seconds (review only). */
  at: number | null;
  /** Review cameras; "chase" is the game. */
  cam: CamMode;
}

export const DEFAULT_TRACK_ID = "meadow-mix";
export const DEFAULT_CRITTER_ID = "bodo";

export function parseRaceOptions(
  search: string | URLSearchParams,
): RaceOptions {
  const p = typeof search === "string" ? new URLSearchParams(search) : search;

  const trackId = TRACKS.some((t) => t.id === p.get("track"))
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
  const autoRaw = p.get("auto");
  return {
    trackId,
    critterId,
    gadget: p.get("gadget") !== "0",
    ...(gadgetId ? { gadgetId } : {}),
    seed,
    auto: autoRaw !== null && autoRaw !== "0" && autoRaw !== "false",
    at: atSec,
    cam,
  };
}

export function randomSeed(): number {
  return Math.floor(Math.random() * 1_000_000);
}

export function trackFor(opts: RaceOptions): Track {
  return TRACKS.find((t) => t.id === opts.trackId) ?? at(TRACKS, 0);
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

/** All six racers in lanes 0 to 5; only your critter carries the gadget. */
export function buildRaceInput(opts: RaceOptions, seed: number): RaceInput {
  const mine = yourLane(opts);
  const gadget = findGadget(opts.gadgetId ?? "") ?? PUFF_FLOATIES;
  return {
    track: trackFor(opts),
    seed,
    entries: laneOrder(opts.critterId).map((critter, lane) => ({
      critter,
      lane,
      gadget: opts.gadget && lane === mine ? gadget : null,
    })),
  };
}
