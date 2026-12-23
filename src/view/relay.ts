/**
 * The pure side of a relay on screen (docs/design/07_beta.md, "Relay"): who
 * races at a time, when the next friend takes over, and how the two look in
 * the moment of the swap. No DOM, no Three.js.
 */

import { TERRAINS } from "../core/critters";
import { lookKey } from "../core/look";
import { sectionType } from "../core/sections";
import type { Critter, Entry, RaceResult, Terrain, Worn } from "../core/types";

/** Seconds the friend who has finished its part waves beside the edge. */
export const WAVE_SECONDS = 0.8;
/** Seconds it then takes to shrink away. */
export const FADE_SECONDS = 0.3;
export const LEAVE_SECONDS = WAVE_SECONDS + FADE_SECONDS;
/** Seconds the next friend takes to hop in. */
export const HOP_SECONDS = 0.35;

/** A stretch of a racer's race run by one friend. */
export interface Leg {
  /** Race time the friend takes over. */
  time: number;
  /** Distance of the edge where it does. */
  dist: number;
  /** First section of the leg. */
  section: number;
  critter: Critter;
}

/** Tells two looks apart: one model is made for each. */
export function friendKey(c: Critter): string {
  return `${c.id}|${lookKey(c)}`;
}

/** The friend who races a terrain; without a team always the same critter. */
export function friendFor(
  entry: Pick<Entry, "critter" | "team">,
  terrain: Terrain,
): Critter {
  return entry.team?.[terrain] ?? entry.critter;
}

/** Everyone who races for an entry, the one who starts first. */
export function friendsOf(entry: Pick<Entry, "critter" | "team">): Critter[] {
  const all = [entry.critter, ...TERRAINS.map((t) => friendFor(entry, t))];
  return all.filter(
    (c, i) => all.findIndex((o) => friendKey(o) === friendKey(c)) === i,
  );
}

/** The section a racer is in at a time (the first one before the start). */
export function sectionAt(
  result: RaceResult,
  lane: number,
  time: number,
): number {
  const segments = result.racers.find((r) => r.lane === lane)?.segments ?? [];
  let section = segments[0]?.sectionIndex ?? 0;
  for (const s of segments) {
    if (s.startTime > time) break;
    section = s.sectionIndex;
  }
  return section;
}

/**
 * The legs of a lane, in order. Sections that follow on with the same friend
 * are one leg, so a racer without a team has exactly one.
 */
export function relayLegs(result: RaceResult, lane: number): Leg[] {
  const entry = result.input.entries.find((e) => e.lane === lane);
  const racer = result.racers.find((r) => r.lane === lane);
  if (!entry || !racer) return [];
  const legs: Leg[] = [];
  for (const s of racer.segments) {
    const kind = result.input.track.sections[s.sectionIndex]?.kind;
    if (!kind) continue;
    const critter = friendFor(entry, sectionType(kind).terrain);
    const last = legs[legs.length - 1];
    if (last && friendKey(last.critter) === friendKey(critter)) continue;
    legs.push({
      time: last ? s.startTime : 0,
      dist: s.startDist,
      section: s.sectionIndex,
      critter,
    });
  }
  return legs;
}

/** The leg that runs at a time. */
export function legIndex(legs: readonly Leg[], time: number): number {
  let i = 0;
  while (i + 1 < legs.length && time >= (legs[i + 1] as Leg).time) i++;
  return i;
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/**
 * The friend who steps aside, `age` seconds after the swap: how far it has
 * moved to the side (0 to 1) and its size. Null once it is gone.
 */
export function leaving(age: number): { side: number; scale: number } | null {
  if (age < 0 || age >= LEAVE_SECONDS) return null;
  const fade = clamp01((age - WAVE_SECONDS) / FADE_SECONDS);
  return {
    side: clamp01(age / 0.2),
    scale: (1 - 0.18 * clamp01(age / 0.2)) * (1 - fade),
  };
}

/** The friend who hops in: height (metres) and size, `age` seconds in. */
export function arriving(age: number): { up: number; scale: number } {
  const k = clamp01(age / HOP_SECONDS);
  const air = Math.sin(k * Math.PI);
  return { up: 0.75 * air, scale: 0.55 + 0.45 * k + 0.2 * air };
}

/** One critter for each different face. */
function byLook(all: Critter[]): Critter[] {
  return all.filter(
    (c, i) => all.findIndex((o) => lookKey(o) === lookKey(c)) === i,
  );
}

/** Every friend of every team, for drawing their faces before the race. */
export function allFriends(result: RaceResult): Critter[] {
  return byLook(
    result.input.entries.flatMap((e) => (e.team ? friendsOf(e) : [])),
  );
}

/** Every face that shows in a race, in a team or not. */
export function allFaces(result: RaceResult): Critter[] {
  return byLook(result.input.entries.flatMap(friendsOf));
}

export interface TeamSlot {
  terrain: Terrain;
  speciesId: string;
  colour: string;
  hat?: string | undefined;
  wear?: Worn | undefined;
  /** True for the terrain being raced now. */
  on: boolean;
}

/** Your four friends in terrain order; null for a racer without a team. */
export function teamRow(
  entry: Pick<Entry, "critter" | "team">,
  current: Terrain,
): TeamSlot[] | null {
  if (!entry.team) return null;
  return TERRAINS.map((terrain) => {
    const c = friendFor(entry, terrain);
    return {
      terrain,
      speciesId: c.speciesId,
      colour: c.colour,
      hat: c.hat,
      wear: c.wear,
      on: terrain === current,
    };
  });
}
