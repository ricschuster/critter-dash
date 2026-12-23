/**
 * The sound of a race: the fly-over, the world's piece from "Go!", its last
 * stretch, your critter's own noises, and your finish.
 */
import { play } from "../audio/effects";
import type { EffectId, MusicId, StingerId } from "../audio/ids";
import { createStepper } from "../audio/movement";
import {
  playMusic,
  playStinger,
  preloadMusic,
  preloadStinger,
  START_DELAY,
  setStretch,
  stopMusic,
  stopStinger,
  wantedMusic,
} from "../audio/music";
import { CHEER_MAX } from "../core/cheers";
import { racerFor } from "../core/simulation";
import type { RaceResult, ThemeId } from "../core/types";
import { bestLane } from "./family";
import type { Pass } from "./passes";
import { relayLegs } from "./relay";
import type { Phase } from "./trackPath";

/** The extra layer comes in with this share of your race left. */
export const STRETCH_LEFT = 0.25;
/** An overtake is heard, but a dash is louder. */
const PASS_GAIN = 0.6;
/** Not on top of a dash or a gadget that has just been heard (seconds). */
const PASS_CLEAR = 0.35;
/** Seconds the race piece takes to stop. */
const STOP = 0.4;

/** Start times of your gadget uses, also when one follows right on another. */
export function gadgetUseTimes(result: RaceResult, mine: number): number[] {
  return result.events.flatMap((e) =>
    e.type === "gadgetFire" && e.lane === mine ? [e.time] : [],
  );
}

/** When your gadget runs out; a use that follows on leaves no gap. */
export function gadgetEndTimes(result: RaceResult, mine: number): number[] {
  const { segments, finishTime } = racerFor(result, mine);
  return segments.flatMap((s, i) =>
    s.gadgetActive && !segments[i + 1]?.gadgetActive && s.endTime < finishTime
      ? [s.endTime]
      : [],
  );
}

/** Whose race is heard: yours, or that of the best of the family. */
const starOf = (
  result: RaceResult,
  mine: number,
  family: readonly number[],
): number => (family.length ? bestLane(result, family) : mine);

/** By your place, or in a family race the best place of the family. */
export function finishStinger(
  result: RaceResult,
  mine: number,
  family: readonly number[] = [],
): StingerId {
  const { place } = racerFor(result, starOf(result, mine, family));
  return place === 1 ? "st-win" : place <= 3 ? "st-podium" : "st-finish";
}

interface Cue {
  time: number;
  id: EffectId;
  /** Part of a cheer dash. */
  dash?: boolean;
}

/** Sounds of the family less than this apart are one (seconds). */
const APART = 0.7;

/** But every dash is heard; its parts only this long after the same one. */
const DASH_APART: Partial<Record<EffectId, number>> = { cheer: 2 };
const DASH_GAP = 0.2;

/**
 * Those of all the family, without a din. What is left out depends only on what
 * came before, so a new dash never changes what has been heard.
 */
export function familyCues(
  result: RaceResult,
  family: readonly number[],
): Cue[] {
  let last = Number.NEGATIVE_INFINITY;
  const heard = new Map<EffectId, number>();
  return family
    .flatMap((lane) => cuesFor(result, lane))
    .filter((c) => c.id !== "whoosh-end")
    .sort((a, b) => a.time - b.time)
    .filter((c) => {
      const before = heard.get(c.id) ?? Number.NEGATIVE_INFINITY;
      if (
        c.dash
          ? c.time - before < (DASH_APART[c.id] ?? DASH_GAP)
          : c.time - last < APART
      )
        return false;
      last = c.time;
      heard.set(c.id, c.time);
      return true;
    });
}

const dashSounds = (perfect: boolean, final: boolean): EffectId[] => [
  "whoosh",
  "cheer",
  ...(perfect ? (["golden"] as const) : []),
  ...(final ? (["lead"] as const) : []),
];

/** Gadget, quirk, cheer dash and relay swap sounds of your critter, in time order. */
function cuesFor(result: RaceResult, mine: number): Cue[] {
  const cues = [
    ...gadgetUseTimes(result, mine).map(
      (time): Cue => ({ time, id: "whoosh" }),
    ),
    ...gadgetEndTimes(result, mine).map(
      (time): Cue => ({ time, id: "whoosh-end" }),
    ),
  ];
  for (const e of result.events)
    if (e.type === "quirk" && e.lane === mine)
      cues.push({
        time: e.time,
        id: e.helpful ? "quirk-good" : "quirk-silly",
      });
  // A dash is both: off you go, and the crowd is with you.
  for (const e of result.events)
    if (e.type === "cheer" && e.lane === mine)
      cues.push(
        ...dashSounds(e.perfect, e.use === CHEER_MAX).map(
          (id): Cue => ({ time: e.time, id, dash: true }),
        ),
      );
  for (const leg of relayLegs(result, mine).slice(1))
    cues.push({ time: leg.time, id: "swap" });
  return cues.sort((a, b) => a.time - b.time);
}

export interface RaceSounds {
  /** New race (or none); clears what has fired and stops the last one. */
  reset(result: RaceResult | null): void;
  /** The same race from now on with another cheer dash; nothing is repeated. */
  swap(result: RaceResult): void;
  /** The fly-over before the countdown. */
  intro(): void;
  /** "Go!": its call and the piece start together. */
  go(): void;
  /**
   * Call each frame while racing, with real seconds; does nothing when the
   * clock is frozen.
   */
  update(
    time: number,
    phase: Phase,
    dt: number,
    frozen: boolean,
    pass?: Pass | null,
  ): void;
  /** The scene goes; a finish stinger plays on. */
  stop(): void;
}

export function createRaceSounds(
  mine: number,
  theme: ThemeId,
  family: readonly number[] = [],
): RaceSounds {
  const piece: MusicId = `race-${theme}`;
  let result: RaceResult | null = null;
  let cues: Cue[] = [];
  let fired = 0;
  let home = false;
  let lastPhase: Phase | null = null;
  let whooshed = Number.NEGATIVE_INFINITY;
  let step = createStepper(theme);

  const cuesOf = (r: RaceResult) =>
    family.length ? familyCues(r, family) : cuesFor(r, mine);
  const stop = () => {
    stopStinger("st-intro");
    if (wantedMusic() === piece) stopMusic(STOP);
  };
  return {
    reset(next) {
      stop();
      if (wantedMusic() === "results") stopMusic(STOP);
      result = next;
      cues = next ? cuesOf(next) : [];
      fired = 0;
      home = false;
      lastPhase = null;
      whooshed = Number.NEGATIVE_INFINITY;
      step = createStepper(theme);
    },
    swap(next) {
      result = next;
      // What has been heard is the same in both, so the count still fits.
      cues = cuesOf(next);
      preloadStinger(finishStinger(next, mine, family));
    },
    intro() {
      preloadMusic(piece);
      if (result) preloadStinger(finishStinger(result, mine, family));
      playStinger("st-intro");
    },
    go() {
      play("go", { delay: START_DELAY });
      playMusic(piece);
    },
    update(time, phase, dt, frozen, pass = null) {
      if (frozen || !result) return;
      if (phase === "swim" && lastPhase && lastPhase !== "swim") play("splash");
      lastPhase = phase;
      for (let c = cues[fired]; c && time >= c.time; c = cues[fired]) {
        fired++;
        play(c.id);
        if (c.id === "whoosh") whooshed = time;
      }
      const { finishTime, segments } = racerFor(
        result,
        starOf(result, mine, family),
      );
      if (home) return;
      if (time >= finishTime) {
        home = true;
        play("cheer");
        stopMusic(STOP);
        playStinger(finishStinger(result, mine, family));
        // Follows the stinger, while the others still run.
        playMusic("results");
        return;
      }
      if (time >= finishTime * (1 - STRETCH_LEFT)) setStretch(true);
      // Being passed is silent: no child should be scolded.
      if (pass?.up && time - whooshed > PASS_CLEAR)
        play("whoosh", { gain: PASS_GAIN });
      if (pass?.first) play("lead");
      const segment = segments.find(
        (s) => time >= s.startTime && time < s.endTime,
      );
      step(dt, phase, segment?.speed ?? 0);
    },
    stop,
  };
}
