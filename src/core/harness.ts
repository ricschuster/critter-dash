import {
  CHEER_MAX,
  CHEER_SECONDS,
  CHEER_SPACING,
  finalFrom,
  isFinalNext,
  perfectSpots,
  SPARKS_MAX,
} from "./cheers";
import {
  findSpecies,
  SPECIES,
  STARTER_SPECIES,
  startingStats,
} from "./critters";
import { CUPS, type CupRace, cupRaceInput, PLAYER_LANE } from "./cups";
import {
  GADGETS,
  gadgetAtLevel,
  PUFF_FLOATIES,
  type Tier,
  tierOpenFrom,
} from "./gadgets";
import {
  familyLanes,
  type RaceRef,
  raceInput,
  relayTeam,
  type TeamIds,
  terrainSeconds,
  wildTrack,
} from "./modes";
import { newCritter, newProfile, type Profile } from "./profile";
import {
  CALM,
  positionAt,
  racerFor,
  type SimConfig,
  simulateRace,
  timeAt,
} from "./simulation";
import { trackRefSeconds } from "./tracks";
import type {
  Critter,
  Entry,
  Gadget,
  RaceInput,
  RaceResult,
  RuleId,
  Species,
  Team,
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
  team?: Team,
): Gadget {
  let best: Gadget | undefined;
  let bestSaved = -1;
  for (const g of GADGETS) {
    if (g.tier !== tier) continue;
    const gadget = gadgetAtLevel(g.id, level);
    const entry = { critter, gadget, lane: 0 };
    const entries = [team ? { ...entry, team } : entry];
    const input = { track, seed: 1, entries };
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

/** When a player who cheers steadily gets their first two dashes (seconds). */
export const DASH_TIMES: readonly number[] = [6, 14];
/** Still tapping, for the Final Dash: the first that is allowed counts. */
const TAPS_ON = Array.from({ length: 400 }, (_, i) => 19 + i / 5);
/** A steady player's first `dashes` dashes. */
export const steadyCheers = (dashes: number): number[] => [
  ...DASH_TIMES.slice(0, dashes),
  ...(dashes > DASH_TIMES.length ? TAPS_ON : []),
];
/** The earliest a quick finger has the meter full (seconds). */
const FIRST_DASH = 3;
/** The race modes are measured for a player who gets two of them. */
const MODE_CHEERS = steadyCheers(2);

/** The three starters, or `stats` in all of them, with the best gadget. */
function starterRacers(
  { track, rule }: CupRace,
  stats: Record<Terrain, number> | null,
  tier: Tier,
  level: number,
): { critter: Critter; gadget: Gadget }[] {
  return STARTER_SPECIES.map((speciesId) => {
    const species = findSpecies(speciesId) as Species;
    const critter: Critter = {
      id: "player",
      name: "Player",
      speciesId,
      colour: species.colour,
      stats: stats ?? startingStats(species),
    };
    return { critter, gadget: bestGadget(track, critter, tier, level, rule) };
  });
}

/**
 * Share of races the player finishes in the first `top` places, averaged over
 * the three starter species, with the best gadget of the tier and the first
 * `dashes` of a steady player, the Final Dash with this many sparks.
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
  dashes = 0,
  sparks = SPARKS_MAX,
): number {
  const race = CUPS[cupIndex]?.races[raceIndex];
  if (!race) throw new Error(`No race ${cupIndex}/${raceIndex}`);
  const cheers = steadyCheers(dashes);
  let good = 0;
  for (const { critter, gadget } of starterRacers(race, stats, tier, level)) {
    const input = cupRaceInput(cupIndex, raceIndex, critter, gadget, seed);
    Object.assign(racerEntry(input, PLAYER_LANE), { cheers, sparks });
    for (let i = 0; i < races; i++) {
      const result = simulateRace({ ...input, seed: seed + i });
      if (racerFor(result, PLAYER_LANE).place <= top) good++;
    }
  }
  return good / (races * STARTER_SPECIES.length);
}

/**
 * Wins of a cup's final, all skills at a share: with no dash, with two, and
 * with three, the last without a spark and with all of them.
 */
export function finalWins(
  cupIndex: number,
  share: number,
  races: number,
  seed: number,
): [number, number, number, number] {
  const cup = CUPS[cupIndex];
  if (!cup) throw new Error(`No cup ${cupIndex}`);
  const at = (dashes: number, sparks = 0) =>
    playerRate(
      cupIndex,
      cup.races.length - 1,
      flatStats(share * cup.ceiling),
      bestOpenTier(cupIndex),
      cupIndex === 0 ? 1 : 2,
      1,
      races,
      seed,
      dashes,
      sparks,
    );
  return [at(0), at(2), at(3), at(3, SPARKS_MAX)];
}

/**
 * When the best cheerer dashes: as early as may be where a dash is perfect,
 * found one by one, as each moves the next. Where the spots are too few for
 * `CHEER_MAX` dashes, a plain one goes in between if there is time for it.
 */
export function perfectDashes(input: RaceInput, lane: number): number[] {
  const spots = perfectSpots(input.track);
  const stretch = finalFrom(input.track);
  const entry = racerEntry(input, lane);
  entry.sparks = SPARKS_MAX;
  const plan = (plainAt: number): number[] => {
    const dashes: number[] = [];
    let from = FIRST_DASH;
    while (dashes.length < CHEER_MAX) {
      entry.cheers = [...dashes];
      const result = simulateRace(input);
      const { finishTime } = racerFor(result, lane);
      if (isFinalNext(dashes))
        from = Math.max(from, timeAt(result, lane, stretch) + 0.05);
      const perfect = spots
        .map((s) => {
          const start = Math.max(from, timeAt(result, lane, s.from) + 0.05);
          return start < timeAt(result, lane, s.to) ? start : finishTime;
        })
        .find((t) => t < finishTime);
      const next = dashes.length === plainAt ? from : perfect;
      if (next === undefined || next > finishTime - CHEER_SECONDS) break;
      dashes.push(next);
      from = next + CHEER_SPACING;
    }
    return dashes;
  };
  const best = plan(-1);
  for (let i = 0; i <= best.length && best.length < CHEER_MAX; i++) {
    const more = plan(i);
    if (more.length > best.length) return more;
  }
  return best;
}

/** Wins of a cup's final for the best cheerer, and the perfect dashes in a race. */
export function finalPerfect(
  cupIndex: number,
  share: number,
  races: number,
  seed: number,
): { wins: number; dashes: number } {
  const cup = CUPS[cupIndex];
  const last = (cup?.races.length ?? 0) - 1;
  const race = cup?.races[last];
  if (!cup || !race) throw new Error(`No cup ${cupIndex}`);
  let wins = 0;
  let dashes = 0;
  const racers = starterRacers(
    race,
    flatStats(share * cup.ceiling),
    bestOpenTier(cupIndex),
    cupIndex === 0 ? 1 : 2,
  );
  for (const { critter, gadget } of racers) {
    const plan = cupRaceInput(cupIndex, last, critter, gadget, seed);
    for (let i = 0; i < races; i++) {
      const input = { ...plan, seed: seed + i };
      const cheers = perfectDashes(input, PLAYER_LANE);
      racerEntry(input, PLAYER_LANE).cheers = cheers;
      const result = simulateRace(input);
      dashes += result.events.filter(
        (e) => e.type === "cheer" && e.perfect,
      ).length;
      if (racerFor(result, PLAYER_LANE).place === 1) wins++;
    }
  }
  const n = races * racers.length;
  return { wins: wins / n, dashes: dashes / n };
}

export interface Closeness {
  /** Median seconds between 1st and 2nd at the finish. */
  topGap: number;
  /** Share of the player's race with a rival within NEAR_METRES. */
  near: number;
  /** The same share, of the time the player leads and of the rest. */
  nearLeading: number;
  nearChasing: number;
}

/** A rival this near (metres along the track) is company. */
export const NEAR_METRES = 12;

/** Share of the player's race with a rival within NEAR_METRES. */
export function nearShare(result: RaceResult): number {
  const { finishTime } = racerFor(result, PLAYER_LANE);
  let near = 0;
  let all = 0;
  for (let t = 0; t < finishTime; t += 0.25) {
    const mine = positionAt(result, PLAYER_LANE, t);
    all++;
    if (
      result.racers.some(
        ({ lane }) =>
          lane !== PLAYER_LANE &&
          Math.abs(positionAt(result, lane, t) - mine) <= NEAR_METRES,
      )
    )
      near++;
  }
  return near / Math.max(1, all);
}

/** A rival this near (seconds) is company; a win by more than the other is lonely. */
export const COMPANY_SECONDS = 1;
export const CLEAR_WIN_SECONDS = 2;

export interface RaceShape {
  won: boolean;
  /** Seconds from the player to the next one in; only for a win. */
  lead: number;
  /** Share of the player's race with no rival within COMPANY_SECONDS. */
  alone: number;
}

/** Whether the player had company, and by how much a win was won. */
export function raceShape(result: RaceResult): RaceShape {
  const { finishTime, place } = racerFor(result, PLAYER_LANE);
  const rivals = result.racers.filter((r) => r.lane !== PLAYER_LANE);
  let alone = 0;
  let all = 0;
  for (let t = 0.25; t < finishTime; t += 0.25) {
    const mine = positionAt(result, PLAYER_LANE, t);
    all++;
    const company = rivals.some(({ lane }) => {
      const there = positionAt(result, lane, t);
      const passed =
        there > mine
          ? timeAt(result, lane, mine)
          : timeAt(result, PLAYER_LANE, there);
      return t - passed <= COMPANY_SECONDS;
    });
    if (!company) alone++;
  }
  const lead = Math.min(...rivals.map((r) => r.finishTime)) - finishTime;
  return { won: place === 1, lead, alone: alone / Math.max(1, all) };
}

/** Of many races: wins, and how many of them were lonely or clear. */
export interface WinShape {
  races: number;
  wins: number;
  lonely: number;
  clear: number;
  /** Median seconds a win was won by. */
  lead: number;
}

export function winShape(shapes: readonly RaceShape[]): WinShape {
  const won = shapes.filter((s) => s.won);
  const share = (n: number, of: number) => n / Math.max(1, of);
  const leads = won.map((s) => s.lead).sort((a, b) => a - b);
  return {
    races: shapes.length,
    wins: share(won.length, shapes.length),
    lonely: share(won.filter((s) => s.alone > 0.5).length, won.length),
    clear: share(
      won.filter((s) => s.lead > CLEAR_WIN_SECONDS).length,
      won.length,
    ),
    lead: leads[Math.floor(leads.length / 2)] ?? 0,
  };
}

/** How close a cup race is for a player with skills at a share of the ceiling. */
export function closeness(
  cupIndex: number,
  raceIndex: number,
  share: number,
  races: number,
  seed: number,
  dashes = 0,
): Closeness {
  const cup = CUPS[cupIndex];
  const race = cup?.races[raceIndex];
  if (!cup || !race) throw new Error(`No race ${cupIndex}/${raceIndex}`);
  const stats = flatStats(share * cup.ceiling);
  const level = cupIndex === 0 ? 1 : 2;
  const gaps: number[] = [];
  const time = { leading: 0, chasing: 0 };
  const near = { leading: 0, chasing: 0 };
  for (const { critter, gadget } of starterRacers(
    race,
    stats,
    bestOpenTier(cupIndex),
    level,
  )) {
    const input = cupRaceInput(cupIndex, raceIndex, critter, gadget, seed);
    racerEntry(input, PLAYER_LANE).cheers = steadyCheers(dashes);
    for (let i = 0; i < races; i++) {
      const result = simulateRace({ ...input, seed: seed + i });
      const [first, second] = result.racers
        .map((r) => r.finishTime)
        .sort((a, b) => a - b) as [number, number];
      gaps.push(second - first);
      const { finishTime } = racerFor(result, PLAYER_LANE);
      for (let t = 0; t < finishTime; t += 0.25) {
        const mine = positionAt(result, PLAYER_LANE, t);
        const others = result.racers
          .filter((r) => r.lane !== PLAYER_LANE)
          .map((r) => positionAt(result, r.lane, t) - mine);
        const when = others.every((d) => d < 0) ? "leading" : "chasing";
        time[when]++;
        if (others.some((d) => Math.abs(d) <= NEAR_METRES)) near[when]++;
      }
    }
  }
  gaps.sort((a, b) => a - b);
  return {
    topGap: gaps[Math.floor(gaps.length / 2)] as number,
    near: (near.leading + near.chasing) / (time.leading + time.chasing),
    nearLeading: near.leading / Math.max(1, time.leading),
    nearChasing: near.chasing / Math.max(1, time.chasing),
  };
}

export interface Balance {
  cupId: string;
  /** Top 3 for a new critter in race 1; cup 1 only. */
  newTop3: number | null;
  /** Wins of the final at 75% of the ceiling, with two cheer dashes. */
  finalAt75: number;
  /** Wins of the final at 100% of the ceiling, without any. */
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
  const at = (race: number, value: number, top: number, dashes = 0) =>
    playerRate(
      cupIndex,
      race,
      flatStats(value),
      tier,
      level,
      top,
      races,
      seed,
      dashes,
    );
  const last = CUPS[cupIndex - 1];
  return {
    cupId: cup.id,
    newTop3:
      cupIndex === 0
        ? playerRate(0, 0, null, "sprout", 1, 3, races, seed)
        : null,
    finalAt75: at(final, 0.75 * cup.ceiling, 1, 2),
    finalAt100: at(final, cup.ceiling, 1),
    entryTop3: last ? at(0, last.ceiling, 3) : null,
  };
}

/* Race modes (docs/design/07_beta.md, aims under "Race modes"). */

/** The gadget level that the targets of a cup are for. */
const levelIn = (cupIndex: number): number => (cupIndex === 0 ? 1 : 2);

/**
 * A player in a cup with every cup friend so far, all with these skills, and
 * with all gadgets of the best tier.
 */
function modePlayer(
  cupIndex: number,
  speciesId: string,
  stats: Record<Terrain, number>,
  id = "player",
  level = levelIn(cupIndex),
): Profile {
  const p = newProfile(id, "Player", speciesId);
  const tier = bestOpenTier(cupIndex);
  const gadgets = GADGETS.filter((g) => g.tier === tier);
  const friends = CUPS.slice(0, cupIndex).flatMap((c) => c.prizeSpecies ?? []);
  return {
    ...p,
    gadgets: Object.fromEntries(gadgets.map((g) => [g.id, level])),
    cup: cupIndex,
    steps: CUPS.map((_, i) => (i < cupIndex ? 5 : i === cupIndex ? 2 : 0)),
    critters: [...STARTER_SPECIES, ...friends].map((s) => ({
      ...newCritter(s),
      stats: { ...stats },
    })),
    activeCritter: speciesId,
  };
}

/** The best gadget of the best tier, as in the cup targets. */
function modeGadget(cupIndex: number, input: RaceInput, lane: number): Gadget {
  const entry = racerEntry(input, lane);
  return bestGadget(
    input.track,
    entry.critter,
    bestOpenTier(cupIndex),
    levelIn(cupIndex),
    input.rule,
    entry.team,
  );
}

function racerEntry(input: RaceInput, lane: number): Entry {
  const entry = input.entries.find((e) => e.lane === lane);
  if (!entry) throw new Error(`No entry in lane ${lane}`);
  return entry;
}

/** Share of races with a gold and with any medal. */
export interface MedalRate {
  gold: number;
  medal: number;
}

function medalRate(
  players: readonly Profile[],
  cupIndex: number,
  refFor: (i: number) => RaceRef,
  races: number,
  seed: number,
): MedalRate {
  let gold = 0;
  let medal = 0;
  for (const p of players) {
    for (let i = 0; i < races; i++) {
      const input = raceInput(p, refFor(i), null, seed + i);
      const mine = racerEntry(input, PLAYER_LANE);
      mine.gadget = modeGadget(cupIndex, input, PLAYER_LANE);
      mine.cheers = MODE_CHEERS;
      const { place } = racerFor(simulateRace(input), PLAYER_LANE);
      if (place === 1) gold++;
      if (place <= 3) medal++;
    }
  }
  const all = players.length * races;
  return { gold: gold / all, medal: medal / all };
}

/**
 * Wild Race: a new track each time, every skill at a share of the ceiling. A
 * specialist has run at the ceiling, the rest at 30%, and takes the track with
 * the most running of `SPECIALIST_ROLLS`.
 */
export function wildRate(
  cupIndex: number,
  streak: number,
  share: number | "specialist",
  races: number,
  seed: number,
): MedalRate {
  const ceiling = CUPS[cupIndex]?.ceiling ?? 0;
  const special = share === "specialist";
  const stats = flatStats((special ? 0.3 : share) * ceiling);
  if (special) stats.run = ceiling;
  const players = STARTER_SPECIES.map((id) => {
    const p = modePlayer(cupIndex, id, stats);
    return { ...p, modes: { ...p.modes, streak } };
  });
  const refFor = (i: number): RaceRef => ({
    mode: "wild",
    seed: special ? runSeed(cupIndex, seed + i) : seed + i,
  });
  return medalRate(players, cupIndex, refFor, races, seed);
}

/**
 * A round of the event in a run of weeks, every skill at a share of the
 * ceiling. Eight weeks have every event once.
 */
export function eventRate(
  cupIndex: number,
  round: number,
  share: number,
  weeks: readonly number[],
  races: number,
  seed: number,
): MedalRate {
  const stats = flatStats(share * (CUPS[cupIndex]?.ceiling ?? 0));
  const players = STARTER_SPECIES.map((id) => modePlayer(cupIndex, id, stats));
  const refFor = (i: number): RaceRef => ({
    mode: "event",
    week: weeks[i % weeks.length] as number,
    round,
  });
  return medalRate(players, cupIndex, refFor, races, seed);
}

export const SPECIALIST_ROLLS = 8;

/** The most running of a player's rolls; each `n` has its own rolls. */
function runSeed(cupIndex: number, n: number): number {
  const run = (seed: number) => {
    const { track } = wildTrack(seed, cupIndex);
    return terrainSeconds(track.sections).run / trackRefSeconds(track);
  };
  return Array.from(
    { length: SPECIALIST_ROLLS },
    (_, i) => n * SPECIALIST_ROLLS + i,
  ).reduce((a, b) => (run(b) > run(a) ? b : a));
}

/** A trail with its skill at 75% and the rest at 50%, by starters it suits. */
export function trailRate(
  terrain: Terrain,
  step: number,
  races: number,
  seed: number,
): MedalRate {
  const ceiling = CUPS[step]?.ceiling ?? 0;
  const stats = { ...flatStats(0.5 * ceiling) };
  stats[terrain] = Math.round(0.75 * ceiling);
  const players = STARTER_SPECIES.filter((id) => {
    const s = findSpecies(id);
    return s?.strong === terrain || s?.second === terrain;
  }).map((id) => modePlayer(step, id, stats));
  return medalRate(
    players,
    step,
    () => ({ mode: "trail", terrain, step }),
    races,
    seed,
  );
}

/**
 * A Star Cup race with all skills at a value and the best sunburst gadget at a
 * level, averaged over the starters: share of races in the first `top` places.
 */
export function starRate(
  cup: number,
  race: number,
  skill: number,
  level: number,
  top: number,
  races: number,
  seed: number,
): number {
  let good = 0;
  for (const id of STARTER_SPECIES) {
    const last = CUPS.length - 1;
    const p = modePlayer(last, id, flatStats(skill), "player", level);
    const input = raceInput(p, { mode: "star", cup, race }, null, seed);
    const mine = racerEntry(input, PLAYER_LANE);
    const { track, rule } = input;
    mine.gadget = bestGadget(track, mine.critter, "sunburst", level, rule);
    mine.cheers = MODE_CHEERS;
    for (let i = 0; i < races; i++) {
      const result = simulateRace({ ...input, seed: seed + i });
      if (racerFor(result, PLAYER_LANE).place <= top) good++;
    }
  }
  return good / (races * STARTER_SPECIES.length);
}

/** A relay with every leg skill at 60% and the team the game picks. */
export function relayRate(
  step: number,
  races: number,
  seed: number,
): MedalRate & { team: TeamIds } {
  const cupIndex = step + 1;
  const stats = flatStats(0.6 * (CUPS[cupIndex]?.ceiling ?? 0));
  const p = modePlayer(cupIndex, "fox", stats);
  const rate = medalRate(
    [p],
    cupIndex,
    () => ({ mode: "relay", step }),
    races,
    seed,
  );
  return { ...rate, team: relayTeam(p) };
}

export interface FamilyRate {
  /** The newer player is the best placed of the two. */
  newerFirst: number;
  /** One of the two wins the whole race. */
  familyWins: number;
}

/**
 * A new player in the first cup against one in a later cup with 75% skills,
 * each starter against each, both with their own best gadget.
 */
export function familyRate(
  olderCup: number,
  fair: boolean,
  races: number,
  seed: number,
): FamilyRate {
  let newerFirst = 0;
  let familyWins = 0;
  let all = 0;
  for (const a of STARTER_SPECIES) {
    for (const b of STARTER_SPECIES) {
      const start = startingStats(findSpecies(a) as Species);
      const newer = modePlayer(0, a, start, "newer");
      const strong = flatStats(0.75 * (CUPS[olderCup]?.ceiling ?? 0));
      const older = modePlayer(olderCup, b, strong, "older");
      const players = [newer, older].map((p) => ({
        profileId: p.id,
        gadgetId: null,
      }));
      for (let i = 0; i < races; i++) {
        const ref: RaceRef = { mode: "family", seed: seed + i, fair, players };
        const input = raceInput(newer, ref, null, seed + i, [newer, older]);
        const lanes = familyLanes(ref, newer.id);
        const place = [newer, older].map((p) => lanes[p.id] as number);
        const [mine, theirs] = place as [number, number];
        racerEntry(input, mine).gadget = modeGadget(0, input, mine);
        racerEntry(input, theirs).gadget = modeGadget(olderCup, input, theirs);
        const result = simulateRace(input);
        const x = racerFor(result, mine).place;
        const y = racerFor(result, theirs).place;
        if (x < y) newerFirst++;
        if (Math.min(x, y) === 1) familyWins++;
        all++;
      }
    }
  }
  return { newerFirst: newerFirst / all, familyWins: familyWins / all };
}

/**
 * A fair family race of equals in the second cup: how often each player is the
 * best of the family. `dashes[i]` are those of player `i`, sparks and all.
 */
export function familyOdds(
  dashes: readonly number[],
  races: number,
  seed: number,
): number[] {
  const best = dashes.map(() => 0);
  for (const species of STARTER_SPECIES) {
    const stats = flatStats(0.6 * (CUPS[1]?.ceiling ?? 0));
    const players = dashes.map((_, i) =>
      modePlayer(1, species, stats, `p${i}`),
    );
    const [opener] = players as [Profile];
    const refs = players.map((p) => ({ profileId: p.id, gadgetId: null }));
    for (let i = 0; i < races; i++) {
      const ref: RaceRef = {
        mode: "family",
        seed: seed + i,
        fair: true,
        players: refs,
      };
      const input = raceInput(opener, ref, null, seed + i, players);
      const byId = familyLanes(ref, opener.id);
      const lanes = players.map((p) => byId[p.id] as number);
      lanes.forEach((lane, k) => {
        const entry = racerEntry(input, lane);
        entry.gadget = modeGadget(1, input, lane);
        entry.cheers = steadyCheers(dashes[k] as number);
        entry.sparks = SPARKS_MAX;
      });
      const result = simulateRace(input);
      const places = lanes.map((lane) => racerFor(result, lane).place);
      const first = places.indexOf(Math.min(...places));
      best[first] = (best[first] as number) + 1;
    }
  }
  return best.map((n) => n / (races * STARTER_SPECIES.length));
}
