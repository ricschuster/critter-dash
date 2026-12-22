import {
  findSpecies,
  SPECIES,
  STARTER_SPECIES,
  startingStats,
} from "./critters";
import { CUPS, cupRaceInput, PLAYER_LANE } from "./cups";
import {
  GADGETS,
  gadgetAtLevel,
  PUFF_FLOATIES,
  type Tier,
  tierOpenFrom,
} from "./gadgets";
import {
  racerFor,
  SIM_CONFIG,
  type SimConfig,
  simulateRace,
} from "./simulation";
import type {
  Critter,
  Gadget,
  RuleId,
  Species,
  Terrain,
  Track,
} from "./types";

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

const BLANK = { name: "tmp", colour: "#888888", quirks: [] };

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
    ...BLANK,
    id: "tmp-strong",
    strong: terrain,
    second: a,
    weak: b,
  };
  const weakSp: Species = {
    ...BLANK,
    id: "tmp-weak",
    strong: a,
    second: b,
    weak: terrain,
  };
  const neutralSp: Species = {
    ...BLANK,
    id: "tmp-neutral",
    strong: a,
    second: b,
    weak: c,
  };
  const track: Track = {
    id: "one-terrain",
    name: "One terrain",
    theme: "meadow",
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

/* Balance targets (docs/design/06_prototype.md, "Balance targets"). */

const TIERS: readonly Tier[] = ["sprout", "splash", "sparkle", "sunburst"];
/** No luck: used to compare gadgets. */
const CALM: SimConfig = { ...SIM_CONFIG, wobble: 0, quirkChance: 0 };

export function bestOpenTier(cupIndex: number): Tier {
  return [...TIERS].reverse().find((t) => tierOpenFrom[t] <= cupIndex) as Tier;
}

/** The gadget of a tier that saves a critter the most time on a track. */
export function bestGadget(
  track: Track,
  critter: Critter,
  tier: Tier,
  level: number,
  rule?: RuleId,
): Gadget {
  let best: Gadget | undefined;
  let bestSaved = -1;
  for (const g of GADGETS) {
    if (g.tier !== tier) continue;
    const gadget = gadgetAtLevel(g.id, level);
    const input = { track, seed: 1, entries: [{ critter, gadget, lane: 0 }] };
    const result = simulateRace(rule ? { ...input, rule } : input, CALM);
    const saved = racerFor(result, 0).gadgetSaved;
    if (saved > bestSaved) {
      best = gadget;
      bestSaved = saved;
    }
  }
  return best as Gadget;
}

/** For one tier, the share of all cup tracks on which each gadget is best. */
export function gadgetBestShare(tier: Tier): Record<string, number> {
  const critter = makeCritter("c", "fox", 50);
  const races = CUPS.flatMap((c) => c.races);
  const share: Record<string, number> = {};
  for (const g of GADGETS) if (g.tier === tier) share[g.id] = 0;
  for (const { track, rule } of races) {
    const best = bestGadget(track, critter, tier, 1, rule);
    share[best.id] = (share[best.id] as number) + 1 / races.length;
  }
  return share;
}

/** A critter with the same share of the cup ceiling in every skill. */
function flatStats(value: number): Record<Terrain, number> {
  const v = Math.round(value);
  return { run: v, swim: v, climb: v, fly: v };
}

/**
 * Share of races the player finishes in the first `top` places, averaged over
 * the three starter species, with the best gadget of the tier.
 */
export function playerRate(
  cupIndex: number,
  raceIndex: number,
  stats: Record<Terrain, number> | null,
  tier: Tier,
  level: number,
  top: number,
  races: number,
  seed: number,
  config: SimConfig = SIM_CONFIG,
): number {
  const race = CUPS[cupIndex]?.races[raceIndex];
  if (!race) throw new Error(`No race ${cupIndex}/${raceIndex}`);
  let good = 0;
  for (const speciesId of STARTER_SPECIES) {
    const species = findSpecies(speciesId) as Species;
    const critter: Critter = {
      id: "player",
      name: "Player",
      speciesId,
      colour: species.colour,
      stats: stats ?? startingStats(species),
    };
    const gadget = bestGadget(race.track, critter, tier, level, race.rule);
    for (let i = 0; i < races; i++) {
      const result = simulateRace(
        cupRaceInput(cupIndex, raceIndex, critter, gadget, seed + i),
        config,
      );
      if (racerFor(result, PLAYER_LANE).place <= top) good++;
    }
  }
  return good / (races * STARTER_SPECIES.length);
}

export interface Balance {
  cupId: string;
  /** Top 3 for a new critter in race 1; cup 1 only. */
  newTop3: number | null;
  /** Wins of the final at 75% and at 100% of the ceiling. */
  finalAt75: number;
  finalAt100: number;
  /** Top 3 in race 1 at 100% of the last ceiling; from cup 2. */
  entryTop3: number | null;
}

export function balance(
  cupIndex: number,
  races: number,
  seed: number,
): Balance {
  const cup = CUPS[cupIndex];
  if (!cup) throw new Error(`No cup ${cupIndex}`);
  const tier = bestOpenTier(cupIndex);
  const level = cupIndex === 0 ? 1 : 2;
  const final = cup.races.length - 1;
  const at = (race: number, value: number, top: number) =>
    playerRate(cupIndex, race, flatStats(value), tier, level, top, races, seed);
  const last = CUPS[cupIndex - 1];
  return {
    cupId: cup.id,
    newTop3:
      cupIndex === 0
        ? playerRate(0, 0, null, "sprout", 1, 3, races, seed)
        : null,
    finalAt75: at(final, 0.75 * cup.ceiling, 1),
    finalAt100: at(final, cup.ceiling, 1),
    entryTop3: last ? at(0, last.ceiling, 3) : null,
  };
}
