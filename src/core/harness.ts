import { SPECIES } from "./critters";
import { PUFF_FLOATIES } from "./gadgets";
import { type SimConfig, simulateRace } from "./simulation";
import type { Critter, Gadget, Species, Terrain, Track } from "./types";

/** Tuning harness (design note "Tuning harness", #17). Pure: no Node or DOM. */

const TERRAIN_KINDS: Record<Terrain, "run" | "swim" | "climb" | "glide"> = {
  run: "run",
  swim: "swim",
  climb: "climb",
  fly: "glide",
};

function makeCritter(
  id: string,
  speciesId: string,
  statValue: number,
): Critter {
  return {
    id,
    name: id,
    speciesId,
    colour: "#888888",
    stats: {
      run: statValue,
      swim: statValue,
      climb: statValue,
      fly: statValue,
    },
  };
}

/** The reference critter's stat: 0.6 of the cup ceiling, scaled by a multiplier. */
function refStat(track: Track, multiplier = 1): number {
  return 0.6 * track.cupCeiling * multiplier;
}

/** Share of races the weaker racer (every stat times 1 - powerCut) wins. */
export function headToHead(
  config: SimConfig,
  track: Track,
  powerCut: number,
  races: number,
  seed: number,
): number {
  const strong = makeCritter("ref", "fox", refStat(track));
  const weak = makeCritter("weak", "fox", refStat(track, 1 - powerCut));
  let wins = 0;
  for (let i = 0; i < races; i++) {
    const weakLane = i % 2;
    const result = simulateRace(
      {
        track,
        seed: seed + i,
        entries: [
          { critter: weakLane === 0 ? weak : strong, gadget: null, lane: 0 },
          { critter: weakLane === 1 ? weak : strong, gadget: null, lane: 1 },
        ],
      },
      config,
    );
    const w = result.racers.find((r) => r.lane === weakLane);
    const s = result.racers.find((r) => r.lane !== weakLane);
    if (w && s && w.finishTime < s.finishTime) wins++;
  }
  return wins / races;
}

function soloTime(
  config: SimConfig,
  track: Track,
  critter: Critter,
  gadget: Gadget | null,
  seed: number,
): number {
  const result = simulateRace(
    { track, seed, entries: [{ critter, gadget, lane: 0 }] },
    config,
  );
  const r = result.racers[0];
  if (!r) throw new Error("No racer");
  return r.finishTime;
}

export interface GadgetWeight {
  /** Mean seconds Puff Floaties save the reference critter. */
  floatiesSaved: number;
  /** Mean seconds 10% more power gains the reference critter. */
  powerGain: number;
  /** floatiesSaved / powerGain; 0 if there is no power gain. */
  ratio: number;
}

export function gadgetWeight(
  config: SimConfig,
  track: Track,
  races: number,
  seed: number,
): GadgetWeight {
  const ref = makeCritter("ref", "fox", refStat(track));
  const strong = makeCritter("ref10", "fox", refStat(track, 1.1));
  let saved = 0;
  let gain = 0;
  for (let i = 0; i < races; i++) {
    const s = seed + i;
    const base = soloTime(config, track, ref, null, s);
    saved += base - soloTime(config, track, ref, PUFF_FLOATIES, s);
    gain += base - soloTime(config, track, strong, null, s);
  }
  const floatiesSaved = saved / races;
  const powerGain = gain / races;
  return {
    floatiesSaved,
    powerGain,
    ratio: powerGain === 0 ? 0 : floatiesSaved / powerGain,
  };
}

export interface LeaningSwing {
  /** Weak-terrain time divided by strong-terrain time, wobble 0. */
  timeRatio: number;
  /** Power cut (0 to 1) that loses the same time as strong versus weak. */
  equivalentPowerCut: number;
}

/** Runs fn with throwaway species registered, then removes them. */
function withSpecies<T>(extra: Species[], fn: () => T): T {
  const list = SPECIES as Species[];
  list.push(...extra);
  try {
    return fn();
  } finally {
    for (const s of extra) list.splice(list.indexOf(s), 1);
  }
}

export function leaningSwing(
  config: SimConfig,
  terrain: Terrain,
): LeaningSwing {
  const cfg = { ...config, wobble: 0 };
  const others = (["run", "swim", "climb", "fly"] as const).filter(
    (t) => t !== terrain,
  ) as Terrain[];
  const [a, b, c] = others as [Terrain, Terrain, Terrain];
  const strongSp: Species = {
    id: "tmp-strong",
    strong: terrain,
    second: a,
    weak: b,
  };
  const weakSp: Species = {
    id: "tmp-weak",
    strong: a,
    second: b,
    weak: terrain,
  };
  const neutralSp: Species = {
    id: "tmp-neutral",
    strong: a,
    second: b,
    weak: c,
  };
  const track: Track = {
    id: "one-terrain",
    name: "One terrain",
    cupCeiling: 20,
    sections: [{ kind: TERRAIN_KINDS[terrain], refSeconds: 10 }],
  };
  const time = (speciesId: string, multiplier: number): number =>
    soloTime(
      cfg,
      track,
      makeCritter("c", speciesId, refStat(track, multiplier)),
      null,
      1,
    );
  return withSpecies([strongSp, weakSp, neutralSp], () => {
    const timeRatio = time("tmp-weak", 1) / time("tmp-strong", 1);
    const neutral = time("tmp-neutral", 1);
    let lo = 0.01;
    let hi = 1;
    for (let i = 0; i < 60; i++) {
      const mid = (lo + hi) / 2;
      if (time("tmp-neutral", mid) / neutral > timeRatio) lo = mid;
      else hi = mid;
    }
    return { timeRatio, equivalentPowerCut: 1 - (lo + hi) / 2 };
  });
}
