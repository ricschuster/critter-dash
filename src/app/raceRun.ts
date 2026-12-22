/** One cup race of the player: its simulation, and its rewards paid once. */
import { CUPS, cupRaceInput, PLAYER_LANE } from "../core/cups";
import { gadgetAtLevel } from "../core/gadgets";
import { activeOwned, type Profile, toRaceCritter } from "../core/profile";
import { applyRace, type RaceOutcome } from "../core/rewards";
import { racerFor, simulateRace } from "../core/simulation";
import type { RaceResult } from "../core/types";
import { biggestLoss, raceWhy } from "../core/why";
import type { ScreenOf } from "./screen";
import type { GameStore } from "./store";

/** A finished and paid race, for the results screen. */
export interface Settlement {
  cup: number;
  race: number;
  result: RaceResult;
  place: number;
  before: Profile;
  outcome: RaceOutcome;
}

export interface RaceRun {
  readonly result: RaceResult;
  /** Seconds at which the player's critter crosses the line. */
  readonly finishTime: number;
  /** Pays and saves the race; later calls return the first answer. */
  settle(): Settlement;
}

export function createRaceRun(
  store: GameStore,
  { cup, race, gadgetId, seed }: ScreenOf<"race">,
): RaceRun {
  const profile = store.profile;
  if (!profile || !CUPS[cup]) throw new Error("No player or cup for a race");
  const level = profile.gadgets[gadgetId];
  const result = simulateRace(
    cupRaceInput(
      cup,
      race,
      toRaceCritter(profile, activeOwned(profile)),
      level === undefined ? null : gadgetAtLevel(gadgetId, level),
      seed,
    ),
  );
  const { place, finishTime } = racerFor(result, PLAYER_LANE);
  let settled: Settlement | null = null;
  return {
    result,
    finishTime,
    settle() {
      if (settled) return settled;
      const before = store.profile ?? profile;
      const outcome = applyRace(
        before,
        cup,
        race,
        place,
        biggestLoss(raceWhy(result, PLAYER_LANE)),
      );
      settled = { cup, race, result, place, before, outcome };
      store.update(() => outcome.profile);
      return settled;
    },
  };
}
