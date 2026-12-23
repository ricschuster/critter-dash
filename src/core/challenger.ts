/**
 * The challenger (docs/design/10_release_quality.md, T2): before a race the
 * fastest rivals are brought up to the player's critter, so that a strong one
 * has company. It is part of the plan: nobody changes once the race runs. Pure.
 */
import { findSpecies, TERRAINS } from "./critters";
import { GADGETS, gadgetAtLevel, levelOfGadget, TIER_INFO } from "./gadgets";
import { sectionType } from "./sections";
import {
  CALM,
  QUIRK_HELPFUL,
  QUIRK_SILLY,
  racerFor,
  SIM_CONFIG,
  simulateRace,
} from "./simulation";
import { scaleStats } from "./skills";
import type {
  Critter,
  Entry,
  Gadget,
  RuleId,
  Team,
  Terrain,
  Track,
  TrackSection,
} from "./types";

/** A racer without a lane. */
export type Racer = Pick<Entry, "critter" | "gadget" | "team">;

/* Tuning. Leads are shares of the player's time, without luck or cheering. */

/** Up to this lead over the challenger nobody is touched. */
export const FREE_LEAD = 0.035;
/** A lead grows ever slower above that, and never beyond this. */
export const MOST_LEAD = 0.082;
/** The rivals who are brought up: how much farther back than the challenger. */
export const PACK: readonly number[] = [0, 0.005, 0.01, 0.015, 0.02];

/** What a species' quirks do to its speed on a terrain, on average. */
function usualQuirk(speciesId: string, terrain: Terrain): number {
  const { quirkChance } = SIM_CONFIG;
  const own = findSpecies(speciesId)?.quirks ?? [];
  const chance = (helpful: boolean) =>
    own.some((q) => q.terrain === terrain && q.helpful === helpful)
      ? quirkChance
      : 0;
  const good = chance(true);
  const silly = (1 - good) * chance(false);
  return 1 + good * (QUIRK_HELPFUL - 1) + silly * (QUIRK_SILLY - 1);
}

/** Seconds a racer takes on a track with everyday luck. */
export function calmSeconds(
  { critter, gadget, team }: Racer,
  track: Track,
  rule?: RuleId,
): number {
  const entry = { critter, gadget, lane: 0 };
  const entries = [team ? { ...entry, team } : entry];
  const input = { track, seed: 1, entries };
  const { sectionTimes } = racerFor(
    simulateRace(rule ? { ...input, rule } : input, CALM),
    0,
  );
  return sectionTimes.reduce((sum, seconds, i) => {
    const { terrain } = sectionType((track.sections[i] as TrackSection).kind);
    const { speciesId } = team?.[terrain] ?? critter;
    return sum + seconds / usualQuirk(speciesId, terrain);
  }, 0);
}

/** What is left of a lead: more is always more, but never above the most. */
export function keptLead(lead: number, back = 0): number {
  const over = lead - FREE_LEAD - back;
  const room = MOST_LEAD - FREE_LEAD;
  if (over <= 0) return lead;
  return FREE_LEAD + back + (room * over) / (room + over);
}

/** A critter with its skills multiplied, none above the ceiling. */
function lifted(critter: Critter, by: number, ceiling: number): Critter {
  const total = TERRAINS.reduce((sum, t) => sum + critter.stats[t], 0);
  return { ...critter, stats: scaleStats(critter.stats, total * by, ceiling) };
}

function liftedRacer<R extends Racer>(r: R, by: number, track: Track): R {
  const up = (c: Critter) => lifted(c, by, track.cupCeiling);
  if (!r.team) return { ...r, critter: up(r.critter) };
  const team: Team = {
    run: up(r.team.run),
    swim: up(r.team.swim),
    climb: up(r.team.climb),
    fly: up(r.team.fly),
  };
  const leg = TERRAINS.find((t) => r.team?.[t].id === r.critter.id);
  return { ...r, team, critter: leg ? team[leg] : r.critter };
}

/** The rival, made just fast enough: more skill, then a gadget like yours. */
function bringUp<R extends Racer>(
  rival: R,
  goal: number,
  par: Gadget | null,
  track: Track,
  rule?: RuleId,
): R {
  const seconds = (r: Racer) => calmSeconds(r, track, rule);
  if (seconds(rival) <= goal) return rival;
  const critters = rival.team ? Object.values(rival.team) : [rival.critter];
  const least = Math.min(
    ...critters.map((c) => TERRAINS.reduce((sum, t) => sum + c.stats[t], 0)),
  );
  const most = (TERRAINS.length * track.cupCeiling) / Math.max(1, least);
  const withSkill = (r: R): R | null => {
    if (seconds(r) <= goal) return r;
    if (seconds(liftedRacer(r, most, track)) > goal) return null;
    let low = 1;
    let high = most;
    for (let i = 0; i < 9; i++) {
      const by = (low + high) / 2;
      if (seconds(liftedRacer(r, by, track)) > goal) low = by;
      else high = by;
    }
    return liftedRacer(r, high, track);
  };
  const own = withSkill(rival);
  if (own) return own;
  const level = par ? levelOfGadget(par) : 1;
  const likeYours = GADGETS.filter((g) => g.tier === par?.tier).map((g) => ({
    ...rival,
    gadget: gadgetAtLevel(g.id, level),
  }));
  const best = [rival, ...likeYours].reduce((a, b) =>
    seconds(b) < seconds(a) ? b : a,
  );
  return withSkill(best) ?? liftedRacer(best, most, track);
}

const TOP_LEVEL = Math.max(
  ...Object.values(TIER_INFO).map((tier) => tier.topLevel),
);

/**
 * The star of a race, brought up. Where skill and a gadget like the player's do
 * not get it to the goal, it takes the gadget of any tier and level that gets
 * it nearest, and past the goal only if none stops short of it.
 */
function bringUpStar<R extends Racer>(
  star: R,
  goal: number,
  par: Gadget | null,
  track: Track,
  rule?: RuleId,
): R {
  const seconds = (r: Racer) => calmSeconds(r, track, rule);
  const best = bringUp(star, goal, par, track, rule);
  if (seconds(best) <= goal) return best;
  const armed = GADGETS.flatMap((g) =>
    Array.from({ length: TOP_LEVEL }, (_, i) => ({
      ...best,
      gadget: gadgetAtLevel(g.id, i + 1),
    })),
  );
  return armed.reduce(
    (a, b) =>
      Math.abs(seconds(b) - goal) < Math.abs(seconds(a) - goal) ? b : a,
    best,
  );
}

/** The rival with less skill, until it takes longer than `limit` seconds. */
export function heldBack<R extends Racer>(
  rival: R,
  limit: number,
  track: Track,
  rule?: RuleId,
): R {
  let out = rival;
  for (let i = 0; i < 80 && calmSeconds(out, track, rule) <= limit; i++) {
    const total = TERRAINS.reduce((sum, t) => sum + out.critter.stats[t], 0);
    const stats = scaleStats(
      out.critter.stats,
      Math.max(TERRAINS.length, total * 0.985 - 1),
      track.cupCeiling,
    );
    out = { ...out, critter: { ...out.critter, stats } };
  }
  return out;
}

/**
 * The field for this player, in the same order, and the id of the challenger.
 * Rivals only ever get faster, but for a race with a `star`. `mine` carries the best gadget the player owns,
 * whatever is picked, so that a good choice still pays.
 */
export function withChallenger<R extends Racer>(
  rivals: readonly R[],
  mine: Racer,
  track: Track,
  rule?: RuleId,
  /** More lead than usual, for races that should be kind. */
  ease = 0,
  /**
   * Id of the rival who has to be the challenger and the fastest on paper: a
   * visitor, or the giant. Whoever would be faster is held back. Not for teams.
   */
  star?: string,
): { rivals: R[]; challenger: string | null } {
  const par = calmSeconds(mine, track, rule);
  const out = [...rivals];
  let left = rivals
    .map((r, i) => ({ i, seconds: calmSeconds(r, track, rule) }))
    .sort((a, b) => a.seconds - b.seconds);
  let challenger: string | null = null;
  const starAt = rivals.findIndex((r) => r.critter.id === star);
  for (const back of PACK) {
    if (challenger === null && starAt >= 0) {
      const own = rivals[starAt] as R;
      const lead = calmSeconds(own, track, rule) / par - 1;
      const kept = keptLead(lead, back + ease);
      if (kept < lead)
        out[starAt] = bringUpStar(
          own,
          par * (1 + kept),
          mine.gadget,
          track,
          rule,
        );
      left = left.filter(({ i }) => i !== starAt);
      challenger = own.critter.id;
      continue;
    }
    let best: { i: number; seconds: number; rival: R } | null = null;
    // The next fastest, or if even its best is too slow here, another one.
    for (const { i, seconds } of left) {
      const lead = seconds / par - 1;
      const kept = keptLead(lead, back + ease);
      const rival = rivals[i] as R;
      const goal = par * (1 + kept);
      const next =
        kept < lead ? bringUp(rival, goal, mine.gadget, track, rule) : rival;
      const now = calmSeconds(next, track, rule);
      if (best && now >= best.seconds) continue;
      best = { i, seconds: now, rival: next };
      if (kept >= lead || now <= goal) break;
    }
    if (!best) break;
    const { i: at, rival } = best;
    out[at] = rival;
    left = left.filter(({ i }) => i !== at);
    challenger ??= rival.critter.id;
  }
  if (starAt >= 0) {
    const first = calmSeconds(out[starAt] as R, track, rule);
    out.forEach((r, i) => {
      if (i !== starAt) out[i] = heldBack(r, first, track, rule);
    });
  }
  return { rivals: out, challenger };
}
