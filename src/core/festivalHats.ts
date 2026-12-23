/**
 * Hats that the others put on while a festival runs
 * (docs/design/11_playtest_wishes.md, E). Only looks: no race goes otherwise.
 */
import { findWearable } from "./cosmetics";
import { type FestivalId, findFestival } from "./season";
import type { Critter, Entry, Team } from "./types";

export const hatsOf = (festival: FestivalId): readonly string[] =>
  findFestival(festival).wearables.filter(
    (id) => findWearable(id)?.slot === "hat",
  );

/** With hat number `i` of the festival, unless it has something on already. */
export function festiveHat(
  critter: Critter,
  festival: FestivalId | null,
  i: number,
): Critter {
  const dressed = critter.hat || Object.keys(critter.wear ?? {}).length > 0;
  if (!festival || dressed) return critter;
  const hats = hatsOf(festival);
  const hat = hats[i % hats.length];
  return hat ? { ...critter, hat } : critter;
}

/**
 * The rivals with hats, in turn from lane 0. Players keep what they chose, and
 * so does a rival that is dressed up, such as those of an event.
 */
export function dressRivals(
  entries: readonly Entry[],
  festival: FestivalId | null,
  players: readonly number[],
): Entry[] {
  let n = 0;
  return entries.map((entry) => {
    if (!festival || players.includes(entry.lane)) return entry;
    const i = n++;
    const { critter, team } = entry;
    const put = (c: Critter) => festiveHat(c, festival, i);
    if (!team) return { ...entry, critter: put(critter) };
    const all: Team = {
      run: put(team.run),
      swim: put(team.swim),
      climb: put(team.climb),
      fly: put(team.fly),
    };
    return { ...entry, critter: put(critter), team: all };
  });
}
