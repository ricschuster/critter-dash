/**
 * What the next training run is like (docs/design/10_release_quality.md, R2):
 * its world, how far it has grown, and whether it is a special one. A pure rule
 * of the profile: it counts finished runs, so leaving a run or picking another
 * skill never draws again.
 */
import { CUPS, RACES_PER_CUP } from "../cups";
import type { Profile } from "../profile";
import { hashSeed } from "../rng";
import type { ThemeId } from "../types";
import { SPECIAL_RUNS, type SpecialRun } from "./growth";

export interface RunPlan {
  /** Cup, from 0, that sets the speed and the pieces. */
  level: number;
  world: ThemeId;
  special: SpecialRun | null;
  /** Species id of the critter that runs ahead in a chase. */
  friend: string | null;
}

/** One special run in each this many. */
const SPECIAL_EVERY = 5;
/** The first special run of a new player is their 4th or 5th run. */
const FIRST_SPECIALS = [3, 4];
/** One run in an earlier world in each this many. */
const EARLIER_EVERY = 4;

const worldOf = (cup: number): ThemeId =>
  (CUPS[cup] ?? (CUPS[0] as (typeof CUPS)[number])).theme;

/** A whole number from 0 up to `count`, the same for the same draw. */
function draw(p: Profile, n: number, what: string, count: number): number {
  return hashSeed(n, count, `training-${what}-${p.id}`) % count;
}

/** Everything from 0 up to `count` once in each round, never twice in a row. */
function turn(p: Profile, n: number, what: string, count: number): number {
  const order = (round: number): number[] => {
    const left = Array.from({ length: count }, (_, i) => i);
    const out: number[] = [];
    for (let i = 0; i < count; i++)
      out.push(
        ...left.splice(
          draw(p, round * count + i, `${what}-order`, left.length),
          1,
        ),
      );
    return out;
  };
  const round = Math.floor(n / count);
  const now = order(round);
  // The first of a round is not the last of the one before.
  const swapped = (list: number[], r: number): number[] => {
    const before = r > 0 ? order(r - 1)[count - 1] : undefined;
    if (list[0] !== before) return list;
    const [a, b, ...rest] = list as [number, number, ...number[]];
    return [b, a, ...rest];
  };
  return swapped(now, round)[n % count] as number;
}

/**
 * The special run at a count of finished runs: exactly one in every five, never
 * two in a row, each kind once in every three of them.
 */
export function specialAt(p: Profile, runs: number): SpecialRun | null {
  const block = Math.floor(runs / SPECIAL_EVERY);
  // Never the first of a block, so two can not meet at a border.
  const place =
    block === 0
      ? FIRST_SPECIALS[draw(p, 0, "special", FIRST_SPECIALS.length)]
      : 1 + draw(p, block, "special", SPECIAL_EVERY - 1);
  if (runs % SPECIAL_EVERY !== place) return null;
  return SPECIAL_RUNS[turn(p, block, "kind", SPECIAL_RUNS.length)] ?? null;
}

export function specialRun(p: Profile): SpecialRun | null {
  return specialAt(p, p.album.tally.runs);
}

/** The world of the highest open cup, now and then an earlier one. */
function worldAt(p: Profile, runs: number): number {
  const won = p.steps[p.cup] ?? 0;
  // After the ending all of them take turns.
  if (p.cup === CUPS.length - 1 && won >= RACES_PER_CUP)
    return turn(p, runs, "world", CUPS.length);
  // The first runs in a new cup always show its world.
  if (p.cup === 0 || won === 0) return p.cup;
  const block = Math.floor(runs / EARLIER_EVERY);
  const place = 1 + draw(p, block, "earlier", EARLIER_EVERY - 1);
  return runs % EARLIER_EVERY === place
    ? draw(p, block, "which", p.cup)
    : p.cup;
}

export function planRun(p: Profile): RunPlan {
  const { runs } = p.album.tally;
  const special = specialRun(p);
  let world = worldAt(p, runs);
  // A night run is no change where it is always night.
  if (special === "night" && worldOf(world) === "night")
    world = draw(p, runs, "dark", world);
  const others = p.critters.filter((c) => c.speciesId !== p.activeCritter);
  const friend =
    special === "chase" && others.length > 0
      ? (others[draw(p, runs, "friend", others.length)]?.speciesId ?? null)
      : null;
  return { level: p.cup, world: worldOf(world), special, friend };
}
