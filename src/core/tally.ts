/**
 * What the sticker album counts and the profile does not hold otherwise
 * (docs/design/10_release_quality.md, "Long-term goals"). Kept apart from the
 * goals themselves, so that profile.ts and rewards.ts can use it.
 */
import { befriend, RACE_FRIENDSHIP, TEAM_FRIENDSHIP } from "./friendship";
import type { Profile } from "./profile";
import { racerFor } from "./simulation";
import type { RaceResult, RuleId, Terrain } from "./types";

/** Those of the album; a rule that only an event has is not among them. */
export const RULE_IDS: readonly RuleId[] = [
  "rain",
  "tailwind",
  "gadget-fest",
  "mud",
];
/** A win by less than this many seconds is a win by a whisker. */
export const WHISKER_SECONDS = 0.35;

export interface Tally {
  /** Training runs. */
  runs: number;
  /** Training runs with three stars. */
  perfect: Record<Terrain, number>;
  /** Races won, in every mode. */
  wins: number;
  /** Races won by a whisker. */
  whiskers: number;
  /** Silly quirks of the player's critters in races. */
  silly: number;
  boxes: number;
  /** Species trained, and species raced with. */
  trained: string[];
  raced: string[];
  /** Gadgets raced with. */
  gadgets: string[];
  /** Special rules raced under. */
  rules: RuleId[];
}

export interface AlbumState {
  /** Goal ids, in the order they were met. */
  earned: string[];
  /** The ones the player has not looked at in the album yet. */
  fresh: string[];
  /** Species ids of new friends still to be welcomed. */
  welcome: string[];
  tally: Tally;
}

export function emptyAlbum(): AlbumState {
  return {
    earned: [],
    fresh: [],
    welcome: [],
    tally: {
      runs: 0,
      perfect: { run: 0, swim: 0, climb: 0, fly: 0 },
      wins: 0,
      whiskers: 0,
      silly: 0,
      boxes: 0,
      trained: [],
      raced: [],
      gadgets: [],
      rules: [],
    },
  };
}

const withAll = <T>(list: readonly T[], more: readonly T[]): T[] => [
  ...new Set([...list, ...more]),
];

function counted(p: Profile, change: Partial<Tally>): Profile {
  const { album } = p;
  return { ...p, album: { ...album, tally: { ...album.tally, ...change } } };
}

/** One training run by a critter. */
export function countRun(
  p: Profile,
  speciesId: string,
  terrain: Terrain,
  stars: number,
): Profile {
  const { runs, perfect, trained } = p.album.tally;
  return counted(p, {
    runs: runs + 1,
    perfect:
      stars === 3
        ? { ...perfect, [terrain]: perfect[terrain] + 1 }
        : { ...perfect },
    trained: withAll(trained, [speciesId]),
  });
}

export function countBox(p: Profile): Profile {
  return counted(p, { boxes: p.album.tally.boxes + 1 });
}

/** One finished race of this player, who ran in the lane. */
export function countRace(
  p: Profile,
  result: RaceResult,
  lane: number,
): Profile {
  const { tally } = p.album;
  const { input, racers, events } = result;
  const entry = input.entries.find((e) => e.lane === lane);
  if (!entry) return p;
  const { place, finishTime } = racerFor(result, lane);
  const won = place === 1;
  const second = racers.find((r) => r.place === 2);
  const close =
    won && !!second && second.finishTime - finishTime < WHISKER_SECONDS;
  const mine = (entry.team ? Object.values(entry.team) : [entry.critter]).map(
    (c) => c.speciesId,
  );
  const friends = befriend(
    p,
    mine,
    entry.team ? TEAM_FRIENDSHIP : RACE_FRIENDSHIP,
  );
  return counted(friends, {
    wins: tally.wins + (won ? 1 : 0),
    whiskers: tally.whiskers + (close ? 1 : 0),
    silly:
      tally.silly +
      events.filter((e) => e.type === "quirk" && e.lane === lane && !e.helpful)
        .length,
    raced: withAll(tally.raced, mine),
    gadgets: withAll(tally.gadgets, entry.gadget ? [entry.gadget.id] : []),
    rules: withAll(
      tally.rules,
      RULE_IDS.filter((r) => r === input.rule),
    ),
  });
}
