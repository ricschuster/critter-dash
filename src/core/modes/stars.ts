/**
 * The Star Cups (docs/design/10_release_quality.md, "Long-term goals"): the six
 * cups again after the golden acorn, all at ceiling 100, with a special rule in
 * every race and the same rivals, much stronger.
 */
import { CUPS, type Cup, RIVAL_SPREAD, rivalGadget } from "../cups";
import type { Tier } from "../gadgets";
import type { Gadget, RuleId, Track } from "../types";
import { keptStats } from "./stats";

export const STAR_CEILING = 100;

/** Each works on a terrain of its track. A cup race's own rule changes too. */
export const STAR_RULES: readonly (readonly RuleId[])[] = [
  ["tailwind", "rain", "mud", "gadget-fest", "rain"],
  ["mud", "gadget-fest", "tailwind", "mud", "rain"],
  ["gadget-fest", "mud", "rain", "tailwind", "mud"],
  ["rain", "mud", "tailwind", "gadget-fest", "tailwind"],
  ["mud", "gadget-fest", "tailwind", "rain", "gadget-fest"],
  ["tailwind", "rain", "gadget-fest", "mud", "tailwind"],
];

/* Tuning (docs/design/10_release_quality.md, "Build notes"). */

/** Rivals' average skill as a share of the ceiling, by cup and race. */
export const STAR_SHARE: readonly (readonly number[])[] = [
  [0.74, 0.715, 0.815, 0.745, 0.9225],
  [0.745, 0.67, 0.81, 0.785, 0.93],
  [0.765, 0.735, 0.805, 0.735, 0.975],
  [0.765, 0.655, 0.69, 0.785, 0.96],
  [0.765, 0.745, 0.745, 0.755, 0.975],
  [0.785, 0.745, 0.77, 0.87, 0.95],
];
/** Rival gadgets: tier and level, one per rival. */
const STAR_KIT: readonly (readonly [Tier, number])[] = [
  ["sunburst", 6],
  ["sunburst", 6],
  ["sparkle", 8],
  ["sunburst", 6],
  ["sparkle", 8],
];

function starCup(cup: Cup, cupIndex: number): Cup {
  return {
    ...cup,
    id: `star-${cup.id}`,
    ceiling: STAR_CEILING,
    prizeSpecies: null,
    races: cup.races.map((race, raceIndex) => {
      const track: Track = {
        ...race.track,
        id: `star-${race.track.id}`,
        cupCeiling: STAR_CEILING,
      };
      const share = STAR_SHARE[cupIndex]?.[raceIndex] ?? 0;
      const n = race.rivals.length;
      const badRival = (raceIndex * 2 + 1) % n;
      const taken: Gadget[] = [];
      const rivals = race.rivals.map(({ critter }, i) => {
        const [tier, level] = STAR_KIT[i] as readonly [Tier, number];
        const spread = RIVAL_SPREAD[(i + raceIndex) % n] as number;
        const stats = keptStats(critter, share * spread, STAR_CEILING);
        const bad = i === badRival;
        const gadget = rivalGadget(track, tier, level, bad, i, taken);
        taken.push(gadget);
        return { critter: { ...critter, stats }, gadget };
      });
      return {
        track,
        rule: STAR_RULES[cupIndex]?.[raceIndex] as RuleId,
        rivals,
      };
    }),
  };
}

export const STAR_CUPS: readonly Cup[] = CUPS.map(starCup);
