/** What the results screen says and where its buttons lead, in every mode. */

import { boxCount } from "../core/boxKinds";
import { TERRAINS } from "../core/critters";
import { CUPS, RACES_PER_CUP } from "../core/cups";
import {
  eventPlace,
  GOLD,
  type Medal,
  type RaceRef,
  refOpen,
} from "../core/modes";
import { relayTeam } from "../core/modes/team";
import { nextSkill, readyFor, trainingDue } from "../core/nextRace";
import {
  activeOwned,
  ceilingFor,
  EVENT_ROUNDS,
  eventDone,
  findOwned,
  type OwnedCritter,
  type Profile,
} from "../core/profile";
import type { Terrain } from "../core/types";
import type { IconName } from "../ui/kit/icons";
import { changeFamily } from "./family";
import type { Settlement } from "./raceRun";
import type { Screen } from "./screen";

export interface NextUp {
  label: string;
  icon: IconName;
  screen: Screen;
}

const setup = (ref: RaceRef): Screen => ({ id: "setup", ref });

/** The big button. `seed` makes the next track of a wild or family race. */
export function nextUp(
  s: Settlement,
  seed: number,
  profiles: readonly Profile[],
): NextUp {
  const { ref, outcome } = s;
  const { profile } = outcome;
  switch (ref.mode) {
    case "cup": {
      const { cup, race } = ref;
      if (outcome.cupWon)
        return {
          label: cup < CUPS.length - 1 ? "Next cup" : "Cups",
          icon: "flag",
          screen: { id: "cups" },
        };
      const next = race + 1;
      if ((profile.steps[cup] ?? 0) < next)
        return { label: "Retry", icon: "retry", screen: setup(ref) };
      return next < RACES_PER_CUP
        ? {
            label: "Next race",
            icon: "flag",
            screen: setup({ mode: "cup", cup, race: next }),
          }
        : { label: "Cups", icon: "flag", screen: { id: "cups", cup } };
    }
    case "star": {
      if (outcome.star)
        return {
          label: "Star Cups",
          icon: "star",
          screen: { id: "cups", star: true },
        };
      const next = { ...ref, race: ref.race + 1 };
      if ((profile.modes.stars[ref.cup] ?? 0) <= ref.race)
        return { label: "Retry", icon: "retry", screen: setup(ref) };
      return refOpen(profile, next)
        ? { label: "Next race", icon: "flag", screen: setup(next) }
        : {
            label: "Star Cups",
            icon: "star",
            screen: { id: "cups", cup: ref.cup, star: true },
          };
    }
    case "wild":
      return {
        label: "Race on",
        icon: "dice",
        screen: setup({ mode: "wild", seed }),
      };
    case "event": {
      const { week, round } = ref;
      if (!outcome.advanced && eventDone(profile, week) <= round)
        return { label: "Retry", icon: "retry", screen: setup(ref) };
      const next = { ...ref, round: round + 1 };
      return round + 1 < EVENT_ROUNDS
        ? { label: "Next round", icon: "flag", screen: setup(next) }
        : { label: "Event", icon: "flag", screen: { id: "event" } };
    }
    // For fun, so not the way on that the other modes have.
    case "visit":
      return { label: "Again!", icon: "retry", screen: setup(ref) };
    case "trail":
    case "relay": {
      const medals =
        ref.mode === "trail"
          ? profile.modes.trails[ref.terrain]
          : profile.modes.relays;
      if (outcome.medal === 0 || medals[ref.step] !== GOLD)
        return { label: "Retry", icon: "retry", screen: setup(ref) };
      const next = { ...ref, step: ref.step + 1 };
      if (refOpen(profile, next))
        return { label: "Next race", icon: "flag", screen: setup(next) };
      return ref.mode === "trail"
        ? {
            label: "Trails",
            icon: "flag",
            screen: { id: "trails", terrain: ref.terrain },
          }
        : { label: "Relays", icon: "flag", screen: { id: "relays" } };
    }
    case "family":
      return {
        label: "Again!",
        icon: "dice",
        screen: setup(changeFamily(ref, { seed }, profiles, profile)),
      };
  }
}

export const MEDAL_NAMES: Record<Medal, string> = {
  0: "No medal",
  1: "Bronze",
  2: "Silver",
  3: "Gold",
};

export function headline(s: Settlement): string {
  const { ref, place, outcome, before } = s;
  switch (ref.mode) {
    case "star":
    case "cup": {
      const final = ref.race === RACES_PER_CUP - 1;
      if (outcome.star) return "You won a star!";
      if (outcome.cupWon) return "You won the cup!";
      if (place === 1) return "You won!";
      if (outcome.advanced) return "You are through!";
      if (place > 3) return "Good try!";
      return final ? "So close!" : "Great race!";
    }
    case "event":
      if (outcome.eventWon) return "Event won!";
      if (place === 1) return "You won!";
      if (outcome.advanced) return "You are through!";
      if (place > 3) return "Good try!";
      return ref.round === EVENT_ROUNDS - 1 ? "So close!" : "Great race!";
    case "wild":
      if (outcome.streakEnded) return `Streak over: ${before.modes.streak}!`;
      return place === 1
        ? "You won!"
        : place <= 3
          ? "Great race!"
          : "So close!";
    case "visit":
      return place === 1
        ? "You won!"
        : place <= 3
          ? "Great race!"
          : "What fun!";
    case "trail":
    case "relay":
      return outcome.medal > 0 ? `${MEDAL_NAMES[outcome.medal]}!` : "So close!";
    case "family": {
      const winner = s.family?.racers.find(
        (r) => r.profileId === s.family?.winner,
      );
      const name = winner?.name ?? "";
      // The best of the family may still be behind a computer critter.
      const first = s.result.racers.some(
        (r) => r.lane === winner?.lane && r.place === 1,
      );
      return first ? `${name} wins!` : `Best of us: ${name}!`;
    }
  }
}

/** Race counts worth a word. */
const ROUND_NUMBERS = [10, 25, 50, 100, 200, 300, 500, 1000];

/** Something this player has not done before; null most of the time. */
export function momentOf({
  ref,
  before,
  outcome,
  family,
}: Settlement): string | null {
  // On a shared screen it would only be true of one.
  if (family) return null;
  if (
    ref.mode === "wild" &&
    outcome.streak > 1 &&
    outcome.streak > before.modes.bestStreak
  )
    return "Longest streak!";
  const races = outcome.profile.racesRun;
  if (races === before.racesRun) return null;
  if (races === 1) return "Your first race!";
  return ROUND_NUMBERS.includes(races) ? `Race number ${races}!` : null;
}

export interface TrainTip {
  terrain: Terrain;
  /** After a relay: the friend with the weak leg, made active first. */
  friend: OwnedCritter | null;
}

/**
 * What to train after this race; nothing after a family race. A trail asks for
 * its own skill, an event for what cost the most time, a relay for its weak leg, all else for what the next race needs.
 */
export function trainTip(
  p: Profile,
  ref: RaceRef,
  lost?: Terrain,
): TrainTip | null {
  if (ref.mode === "family") return null;
  if (ref.mode !== "relay") {
    const own =
      ref.mode === "trail"
        ? (lost ?? ref.terrain)
        : ref.mode === "event"
          ? lost
          : null;
    const room = own && activeOwned(p).stats[own] < ceilingFor(p);
    return { terrain: room ? own : nextSkill(p), friend: null };
  }
  const team = relayTeam(p);
  const leg = (t: Terrain) => findOwned(p, team[t]) as OwnedCritter;
  const skill = (t: Terrain) => leg(t).stats[t];
  const terrain =
    lost && skill(lost) < ceilingFor(p)
      ? lost
      : TERRAINS.reduce((low, t) => (skill(t) < skill(low) ? t : low));
  return { terrain, friend: leg(terrain) };
}

/** Too low a place to go on, so that the big button says Retry. */
export function lostRace({ ref, outcome }: Settlement): boolean {
  if (ref.mode === "trail" || ref.mode === "relay") return outcome.medal === 0;
  if (ref.mode === "family") return false;
  if (ref.mode === "event")
    return (
      !outcome.advanced && eventDone(outcome.profile, ref.week) <= ref.round
    );
  // Only a lost next race asks for practice.
  return outcome.profile.practice > 0;
}

/**
 * After a lost race: whether training is the way on, rather than another try.
 * It is unless a critter that is ready only just missed, and always when the
 * race before was lost as well, without a run in between.
 */
export function trainFirst(s: Settlement, tip: TrainTip | null): boolean {
  const { ref, place, before, outcome } = s;
  if (!tip || ref.mode === "family" || !lostRace(s)) return false;
  const { profile } = outcome;
  const pupil = tip.friend ?? activeOwned(profile);
  if (pupil.stats[tip.terrain] >= ceilingFor(profile)) return false;
  if (before.practice > 0 && before.warmUps === 0) return true;
  const final = "race" in ref && ref.race === RACES_PER_CUP - 1;
  const need = ref.mode === "event" ? eventPlace(ref.round) : final ? 1 : 3;
  const near = place <= need + 1;
  return !near || !readyFor(profile, ref);
}

/**
 * The button that pulses. After a lost race it is the way on. Else, in the cups
 * and on the first day: home for the box if there is one, training while the
 * critter is not ready, or onward.
 */
export function resultsPulse(
  s: Settlement,
  tip: TrainTip | null,
): "home" | "train" | "next" | null {
  const { mode } = s.ref;
  const { profile } = s.outcome;
  if (mode === "family") return null;
  if (lostRace(s)) return trainFirst(s, tip) ? "train" : "next";
  if (mode !== "cup" && mode !== "star" && profile.racesRun > 2) return null;
  if (boxCount(profile) > 0) return "home";
  return trainingDue(profile) ? "train" : "next";
}
