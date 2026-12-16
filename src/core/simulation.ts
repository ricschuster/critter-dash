import { findSpecies, leaningFactor } from "./critters";
import { createRng, hashSeed } from "./rng";
import { sectionLength, sectionType } from "./sections";
import type {
  RaceEvent,
  RaceInput,
  RaceResult,
  RacerResult,
  Segment,
} from "./types";

/** Tuning constants (design note, "Speed"); the harness (#17) may override them. */
export interface SimConfig {
  /** Stat factor offset, as a share of the cup ceiling. */
  statOffset: number;
  /** Stat factor divisor, as a multiple of the cup ceiling. */
  statDivisor: number;
  /** Wobble is uniform in plus or minus this. */
  wobble: number;
  /** Lead change sampling rate in Hz. */
  leadSampleHz: number;
  /** Finish times within this many seconds tie. */
  tieSeconds: number;
}

export const SIM_CONFIG: SimConfig = {
  statOffset: 0.5,
  statDivisor: 1.1,
  wobble: 0.06,
  leadSampleHz: 10,
  tieSeconds: 0.001,
};

/** (stat + 0.5 C) / (1.1 C); 1 for a reference racer at 60% of the ceiling. */
export function statFactor(
  stat: number,
  cupCeiling: number,
  config: SimConfig = SIM_CONFIG,
): number {
  return (
    (stat + config.statOffset * cupCeiling) / (config.statDivisor * cupCeiling)
  );
}

/** The racer in a lane. */
export function racerFor(result: RaceResult, lane: number): RacerResult {
  const r = result.racers.find((x) => x.lane === lane);
  if (!r) throw new Error(`No racer in lane ${lane}`);
  return r;
}

/** Distance in metres at race time t; 0 before the start, track length after the finish. */
export function positionAt(
  result: RaceResult,
  lane: number,
  t: number,
): number {
  const racer = racerFor(result, lane);
  const segs = racer.segments;
  if (t <= 0) return 0;
  if (t >= racer.finishTime) return result.trackLength;
  let lo = 0;
  let hi = segs.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if ((segs[mid] as Segment).endTime <= t) lo = mid + 1;
    else hi = mid;
  }
  const s = segs[lo] as Segment;
  return s.startDist + (t - s.startTime) * s.speed;
}

function simulateRacer(
  input: RaceInput,
  entry: RaceInput["entries"][number],
  sectionStarts: number[],
  config: SimConfig,
): Omit<RacerResult, "place"> {
  const { track, seed } = input;
  const species = findSpecies(entry.critter.speciesId);
  if (!species) throw new Error(`Unknown species ${entry.critter.speciesId}`);
  const rng = createRng(hashSeed(seed, entry.lane, "wobble"));
  const segments: Segment[] = [];
  const sectionTimes: number[] = [];
  let time = 0;
  track.sections.forEach((section, sectionIndex) => {
    const type = sectionType(section.kind);
    const wobble = 1 + config.wobble * (rng.next() * 2 - 1);
    const gadget = 1;
    const speed =
      type.baseSpeed *
      statFactor(entry.critter.stats[type.terrain], track.cupCeiling, config) *
      leaningFactor(species, type.terrain) *
      gadget *
      wobble;
    const startDist = sectionStarts[sectionIndex] as number;
    const length = sectionLength(section);
    // One segment per section for now; #16 splits a section at gadget events.
    const duration = length / speed;
    segments.push({
      startTime: time,
      endTime: time + duration,
      startDist,
      endDist: startDist + length,
      speed,
      sectionIndex,
      gadgetActive: false,
    });
    sectionTimes.push(duration);
    time += duration;
  });
  return {
    lane: entry.lane,
    critterId: entry.critter.id,
    segments,
    sectionTimes,
    finishTime: time,
  };
}

/** Solves a whole race up front, exactly. Same input and config give the same result. */
export function simulateRace(
  input: RaceInput,
  config: SimConfig = SIM_CONFIG,
): RaceResult {
  const { track } = input;
  const sectionStarts: number[] = [];
  let length = 0;
  for (const s of track.sections) {
    sectionStarts.push(length);
    length += sectionLength(s);
  }
  const entries = [...input.entries].sort((a, b) => a.lane - b.lane);
  const raw = entries.map((e) =>
    simulateRacer(input, e, sectionStarts, config),
  );

  // Places: finish time, a tie within tieSeconds goes to the lower lane.
  const order = [...raw].sort((a, b) =>
    Math.abs(a.finishTime - b.finishTime) <= config.tieSeconds
      ? a.lane - b.lane
      : a.finishTime - b.finishTime,
  );
  const racers: RacerResult[] = raw.map((r) => ({
    ...r,
    place: order.indexOf(r) + 1,
  }));

  const result: RaceResult = {
    input,
    racers,
    events: [],
    trackLength: length,
    sectionStarts,
  };

  const events: RaceEvent[] = [{ type: "start", time: 0 }];
  for (const r of racers) {
    for (const s of r.segments) {
      if (s.startDist === sectionStarts[s.sectionIndex]) {
        events.push({
          type: "sectionEnter",
          time: s.startTime,
          lane: r.lane,
          sectionIndex: s.sectionIndex,
        });
      }
    }
    events.push({
      type: "finish",
      time: r.finishTime,
      lane: r.lane,
      place: r.place,
    });
  }

  // Lead changes: sample all positions, emit when the leading lane changes.
  if (racers.length > 0) {
    const end = Math.min(...racers.map((r) => r.finishTime));
    const dt = 1 / config.leadSampleHz;
    let leader = -1;
    for (let k = 0; k * dt <= end + 1e-9; k++) {
      const t = k * dt;
      let best = -1;
      let bestDist = Number.NEGATIVE_INFINITY;
      for (const r of racers) {
        const d = positionAt(result, r.lane, t);
        if (d > bestDist) {
          bestDist = d;
          best = r.lane;
        }
      }
      if (leader !== -1 && best !== leader) {
        events.push({ type: "leadChange", time: t, lane: best });
      }
      leader = best;
    }
  }

  result.events = events.sort((a, b) => a.time - b.time);
  return result;
}
