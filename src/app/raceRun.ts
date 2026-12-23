/** One race of any mode: its simulation, and its rewards paid once. */
import { canCheer, finalFrom } from "../core/cheers";
import { PLAYER_LANE } from "../core/cups";
import { familyFur } from "../core/familyLooks";
import type { FestivalGain } from "../core/festival";
import { dressRivals } from "../core/festivalHats";
import { gadgetAtLevel } from "../core/gadgets";
import {
  type FamilyRef,
  familyLanes,
  type ModeOutcome,
  type RaceRef,
  raceInput,
  settle,
  settleFamily,
  withFestival,
} from "../core/modes";
import { activeOwned, type Profile } from "../core/profile";
import { recordTime } from "../core/records";
import { type FestivalId, festivalOf } from "../core/season";
import { positionAt, racerFor, simulateRace } from "../core/simulation";
import { countRace } from "../core/tally";
import type { RaceInput, RaceResult } from "../core/types";
import { FAMILY_COLOURS } from "../view/family";
import type { ScreenOf } from "./screen";
import type { GameStore } from "./store";
import { today } from "./today";

/** Someone of the family in the race; the colour marks them on screen. */
export interface FamilyRacer {
  profileId: string;
  lane: number;
  name: string;
  colour: string;
}

/** A finished and paid race, for the results screen. */
export interface Settlement {
  ref: RaceRef;
  result: RaceResult;
  place: number;
  before: Profile;
  outcome: ModeOutcome;
  /** Only after a family race: who won, and by profile id what they got. */
  family: {
    racers: FamilyRacer[];
    coins: Record<string, number>;
    winner: string;
    /** Empty when no festival runs. */
    festival: Record<string, FestivalGain>;
  } | null;
}

export interface RaceRun {
  /** Solved again after every cheer dash. */
  readonly result: RaceResult;
  /** Seconds at which your critter, or the best of the family, is home. */
  readonly finishTime: number;
  /** Seconds at which all are home whom someone cheers for. */
  readonly lastHome: number;
  /** Only in a family race. */
  readonly family: FamilyRacer[] | undefined;
  /** The one that runs at the start; it goes on until the race is over. */
  readonly festival: FestivalId | null;
  /** Start times of the cheer dashes in a lane: yours, or that of a player. */
  dashes(lane?: number): readonly number[];
  /**
   * A cheer dash from race time `time` on, for you or for one of the family;
   * `sparks` are for a Final Dash. False, and nothing changes, when the rules do
   * not allow one, or once that critter is home or the race is paid.
   */
  cheer(time: number, sparks?: number, lane?: number): boolean;
  /** Back to the start line, without dashes; not once it is paid. */
  restart(): void;
  /** Pays and saves the race; later calls return the first answer. */
  settle(): Settlement;
  /**
   * Left by the player after "Go!": nothing is paid, and a wild streak ends.
   * Only for the leave button, never for a game closed from outside.
   */
  forfeit(): void;
}

/** Leaving this race after "Go!" costs a streak. */
export function endsStreak(ref: RaceRef, profile: Profile): boolean {
  return ref.mode === "wild" && profile.modes.streak > 0;
}

/** The colour of a player stays the same whoever else takes part. */
export function familyColour(
  profiles: readonly Profile[],
  profileId: string,
): string {
  const i = profiles.findIndex((p) => p.id === profileId);
  return FAMILY_COLOURS[Math.max(0, i) % FAMILY_COLOURS.length] as string;
}

/** The fur of everybody in a family race by profile id; no two look alike. */
export function familyFurs(
  ref: FamilyRef,
  profiles: readonly Profile[],
): Record<string, string> {
  const ids = ref.players.map((x) => x.profileId);
  const playing = profiles.filter((p) => ids.includes(p.id));
  const fur = familyFur(
    playing.map((p) => {
      const { speciesId, colour } = activeOwned(p);
      const player = familyColour(profiles, p.id);
      return { speciesId, colourId: colour, player };
    }),
  );
  return Object.fromEntries(playing.map((p, i) => [p.id, fur[i] as string]));
}

/** The race as it is, with the family told apart by their fur. */
function withFurs(
  input: RaceInput,
  ref: FamilyRef,
  openerId: string,
  profiles: readonly Profile[],
): RaceInput {
  const furs = familyFurs(ref, profiles);
  const lanes = familyLanes(ref, openerId);
  const byLane = new Map(
    Object.entries(furs).map(([id, colour]) => [lanes[id], colour]),
  );
  return {
    ...input,
    entries: input.entries.map((e) => {
      const colour = byLane.get(e.lane);
      return colour ? { ...e, critter: { ...e.critter, colour } } : e;
    }),
  };
}

function familyRacers(
  ref: FamilyRef,
  openerId: string,
  profiles: readonly Profile[],
): FamilyRacer[] {
  const lanes = familyLanes(ref, openerId);
  return ref.players.map(({ profileId }) => ({
    profileId,
    lane: lanes[profileId] as number,
    name: profiles.find((p) => p.id === profileId)?.name ?? "",
    colour: familyColour(profiles, profileId),
  }));
}

export function createRaceRun(
  store: GameStore,
  { ref, gadgetId, seed }: ScreenOf<"race">,
): RaceRun {
  const { profile, profiles } = store;
  if (!profile) throw new Error("No player for a race");
  const level = profile.gadgets[gadgetId];
  const gadget = level === undefined ? null : gadgetAtLevel(gadgetId, level);
  const made = raceInput(profile, ref, gadget, seed, profiles);
  const known =
    ref.mode === "family" ? withFurs(made, ref, profile.id, profiles) : made;
  const festival = festivalOf(today())?.id ?? null;
  const players =
    ref.mode === "family"
      ? Object.values(familyLanes(ref, profile.id))
      : [PLAYER_LANE];
  const input = {
    ...known,
    entries: dressRivals(known.entries, festival, players),
  };
  const stretch = finalFrom(input.track);
  /** The dashes by lane. */
  let cheers: ReadonlyMap<number, { cheers: number[]; sparks: number }> =
    new Map();
  let result = simulateRace(input);
  const runWith = (next: typeof cheers) => {
    cheers = next;
    result = simulateRace({
      ...input,
      entries: input.entries.map((e) => ({ ...e, ...cheers.get(e.lane) })),
    });
  };
  const dashes = (lane = PLAYER_LANE) => cheers.get(lane)?.cheers ?? [];
  const family =
    ref.mode === "family" ? familyRacers(ref, profile.id, profiles) : undefined;
  /** Whoever has someone to cheer for them. */
  const lanes = family?.map((r) => r.lane) ?? [PLAYER_LANE];
  const homeTimes = () => lanes.map((l) => racerFor(result, l).finishTime);
  let settled: Settlement | null = null;
  return {
    get result() {
      return result;
    },
    get finishTime() {
      return Math.min(...homeTimes());
    },
    get lastHome() {
      return Math.max(...homeTimes());
    },
    family,
    festival,
    dashes,
    cheer(time, sparks = 0, lane = PLAYER_LANE) {
      if (settled || !lanes.includes(lane)) return false;
      const near = positionAt(result, lane, time) >= stretch;
      if (!canCheer(dashes(lane), time, near)) return false;
      if (time >= racerFor(result, lane).finishTime) return false;
      const own = { cheers: [...dashes(lane), time], sparks };
      runWith(new Map([...cheers, [lane, own]]));
      return true;
    },
    restart() {
      if (!settled && cheers.size) runWith(new Map());
    },
    settle() {
      if (settled) return settled;
      const before = store.profile ?? profile;
      const { place } = racerFor(result, PLAYER_LANE);
      // For a family race this pays nothing, and only fills in the rest.
      const day = today();
      let outcome = settle(before, ref, place, day);
      let shared: Settlement["family"] = null;
      if (ref.mode === "family" && family) {
        const places = Object.fromEntries(
          family.map((r) => [r.profileId, racerFor(result, r.lane).place]),
        );
        const paid = settleFamily([...store.profiles], ref, places, day);
        const { coins, winner, festival } = paid;
        shared = { racers: family, coins, winner, festival };
        outcome = {
          ...outcome,
          profile: paid.profiles.find((p) => p.id === before.id) ?? before,
          coins: coins[before.id] ?? 0,
        };
        const gain = festival[before.id];
        if (gain) outcome = withFestival(outcome, gain);
        settled = { ref, result, place, before, outcome, family: shared };
        const laneOf = (id: string) =>
          family.find((r) => r.profileId === id)?.lane;
        store.updateAll(() =>
          paid.profiles.map((p) => {
            const lane = laneOf(p.id);
            return lane === undefined ? p : countRace(p, result, lane);
          }),
        );
        return settled;
      }
      settled = { ref, result, place, before, outcome, family: shared };
      store.update(() =>
        countRace(
          recordTime(
            outcome.profile,
            result.input.track.id,
            racerFor(result, PLAYER_LANE).finishTime,
          ),
          result,
          PLAYER_LANE,
        ),
      );
      return settled;
    },
    forfeit() {
      if (settled) return;
      store.update((p) =>
        endsStreak(ref, p) ? { ...p, modes: { ...p.modes, streak: 0 } } : p,
      );
    },
  };
}
