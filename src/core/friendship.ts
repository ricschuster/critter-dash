/**
 * Best friends (docs/design/10_release_quality.md, "More after the ending"):
 * racing and training with a critter grows its friendship, which never falls.
 * Levels pay coins, and three of them a look that only this critter can wear.
 */
import { findSpecies, STARTER_SPECIES, startingStats } from "./critters";
import type { OwnedCritter, Profile } from "./profile";
import type { LookId } from "./types";

/** Friendship needed for each level, from level 1 on. */
export const LEVEL_FROM: readonly number[] = [
  0, 6, 15, 30, 48, 72, 102, 140, 185, 240,
];
export const TOP_LEVEL = LEVEL_FROM.length;

export const RUN_FRIENDSHIP = 1;
export const RACE_FRIENDSHIP = 2;
/** For each of the four in a relay. */
export const TEAM_FRIENDSHIP = 1;
/** Times this for a critter that is behind your best friend. */
const CATCH_UP = 2;
/** A level pays this many coins times its number. */
const LEVEL_COINS = 5;

/** The looks, and the level that brings each. */
export const LOOKS: readonly { id: LookId; level: number; name: string }[] = [
  { id: "trail", level: 3, name: "Sparkle trail" },
  { id: "pattern", level: 6, name: "Fancy pattern" },
  { id: "plate", level: 10, name: "Golden name" },
];

export function levelOf({ friendship }: Pick<OwnedCritter, "friendship">) {
  return LEVEL_FROM.filter((from) => friendship >= from).length;
}

/** How far along the way to the next level, 0 to 1; 1 at the top. */
export function levelShare(c: Pick<OwnedCritter, "friendship">): number {
  const level = levelOf(c);
  const from = LEVEL_FROM[level - 1] as number;
  const to = LEVEL_FROM[level];
  return to === undefined ? 1 : (c.friendship - from) / (to - from);
}

/** Coins for going from one level to another. */
export function levelCoins(from: number, to: number): number {
  let coins = 0;
  for (let level = from + 1; level <= to; level++) coins += LEVEL_COINS * level;
  return coins;
}

/** The looks a critter wears: won, and not taken off. */
export function looksOf(c: OwnedCritter): LookId[] {
  const level = levelOf(c);
  return LOOKS.filter((l) => level >= l.level && !c.hidden.includes(l.id)).map(
    (l) => l.id,
  );
}

/** Takes a won look off, or puts it on again. */
export function toggleLook(
  p: Profile,
  speciesId: string,
  look: LookId,
): Profile {
  return {
    ...p,
    critters: p.critters.map((c) =>
      c.speciesId !== speciesId
        ? c
        : {
            ...c,
            hidden: c.hidden.includes(look)
              ? c.hidden.filter((id) => id !== look)
              : [...c.hidden, look],
          },
    ),
  };
}

/** These critters did something with the player; levels are paid at once. */
export function befriend(
  p: Profile,
  speciesIds: readonly string[],
  points: number,
): Profile {
  const best = Math.max(...p.critters.map(levelOf));
  let { coins } = p;
  const critters = p.critters.map((c) => {
    if (!speciesIds.includes(c.speciesId)) return c;
    const level = levelOf(c);
    const more = points * (level < best ? CATCH_UP : 1);
    const next = { ...c, friendship: c.friendship + more };
    coins += levelCoins(level, levelOf(next));
    return next;
  });
  return { ...p, coins, critters };
}

/** Skill points a critter was given in training, or a little less. */
function trainedPoints({ speciesId, stats }: OwnedCritter): number {
  const values = Object.values(stats);
  const total = values.reduce((a, b) => a + b, 0);
  const species = findSpecies(speciesId);
  // A friend won later joins with four equal skills.
  const start =
    species && STARTER_SPECIES.includes(speciesId)
      ? Object.values(startingStats(species)).reduce((a, b) => a + b, 0)
      : values.length * Math.min(...values);
  return Math.max(0, total - start);
}

/**
 * For a save from before friendship: what the player did, shared out among the
 * critters by how much each was trained. `missing` are the ones without any.
 */
export function friendshipFromPast(
  p: Profile,
  missing: readonly string[],
): Profile {
  if (missing.length === 0) return p;
  const done =
    RUN_FRIENDSHIP * p.album.tally.runs + RACE_FRIENDSHIP * p.racesRun;
  const all = p.critters
    .filter((c) => missing.includes(c.speciesId))
    .reduce((sum, c) => sum + trainedPoints(c), 0);
  let { coins } = p;
  const critters = p.critters.map((c) => {
    if (!missing.includes(c.speciesId)) return c;
    const share =
      all > 0
        ? trainedPoints(c) / all
        : Number(c.speciesId === p.activeCritter);
    const next = { ...c, friendship: Math.floor(done * share) };
    coins += levelCoins(1, levelOf(next));
    return next;
  });
  return { ...p, coins, critters };
}

export interface LevelUp {
  speciesId: string;
  name: string;
  level: number;
  coins: number;
  /** The look that came with it. */
  look: { id: LookId; name: string } | null;
}

/** Whose friendship reached a new level between two moments. */
export function levelUps(before: Profile, after: Profile): LevelUp[] {
  return after.critters.flatMap((c) => {
    const was = before.critters.find((b) => b.speciesId === c.speciesId);
    const [from, level] = [was ? levelOf(was) : 1, levelOf(c)];
    if (level <= from) return [];
    const look = LOOKS.find((l) => l.level > from && l.level <= level) ?? null;
    const coins = levelCoins(from, level);
    return [{ speciesId: c.speciesId, name: c.name, level, coins, look }];
  });
}
