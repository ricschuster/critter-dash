/**
 * URL options for the race view (docs/design/04_race_slice.md, "Race view").
 * Pure: no DOM access, takes a query string or URLSearchParams.
 */
import { M1_CRITTERS } from "../core/critters";
import { PUFF_FLOATIES } from "../core/gadgets";
import { TRACKS } from "../core/tracks";
import type { Critter, RaceInput, Track } from "../core/types";
import { at } from "./trackPath";

export type CamMode = "chase" | "side" | "start";

export interface RaceOptions {
  trackId: string;
  critterId: string;
  gadget: boolean;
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

  const autoRaw = p.get("auto");
  return {
    trackId,
    critterId,
    gadget: p.get("gadget") !== "0",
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

/** Your racer's lane (the critter's index in the M1 list). */
export function yourLane(opts: RaceOptions): number {
  const i = M1_CRITTERS.findIndex((c) => c.id === opts.critterId);
  return Math.max(i, 0);
}

export function raceCritters(): readonly Critter[] {
  return M1_CRITTERS;
}

/** All six racers in lanes 0 to 5; only your critter carries the gadget. */
export function buildRaceInput(opts: RaceOptions, seed: number): RaceInput {
  const mine = yourLane(opts);
  return {
    track: trackFor(opts),
    seed,
    entries: M1_CRITTERS.map((critter, lane) => ({
      critter,
      lane,
      gadget: opts.gadget && lane === mine ? PUFF_FLOATIES : null,
    })),
  };
}
