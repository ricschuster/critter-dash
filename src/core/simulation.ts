import {
  CHEER_BOOST,
  canCheer,
  dashSeconds,
  finalFrom,
  isFinalNext,
  perfectSpots,
  spotAt,
  wholeSparks,
} from "./cheers";
import { findSpecies, leaningFactor } from "./critters";
import { createRng, hashSeed } from "./rng";
import { sectionLength, sectionType } from "./sections";
import type {
  CheerEvent,
  RaceEvent,
  RaceInput,
  RaceResult,
  RacerResult,
  RuleId,
  Segment,
  Terrain,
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
  /** Chance a matching quirk fires on a section. */
  quirkChance: number;
}

export const SIM_CONFIG: SimConfig = {
  statOffset: 0.5,
  statDivisor: 1.1,
  wobble: 0.15,
  leadSampleHz: 10,
  tieSeconds: 0.001,
  quirkChance: 0.25,
};

/**
 * No luck: only skills, leanings, gadgets and the rule count. For comparing
 * times, so it hardly looks for lead changes.
 */
export const CALM: SimConfig = {
  ...SIM_CONFIG,
  wobble: 0,
  quirkChance: 0,
  leadSampleHz: 0.01,
};

/** Speed multiplier on a section with a helpful or a silly quirk. */
export const QUIRK_HELPFUL = 1.12;
export const QUIRK_SILLY = 0.94;
/** Gadget boosts are multiplied by this under the gadget-fest rule. */
export const GADGET_FEST = 1.5;

/** All that the turbo rule does, on every terrain. */
export const TURBO = 1.25;

const RULE_SPEED: Record<RuleId, Partial<Record<Terrain, number>>> = {
  rain: { swim: 0.9 },
  tailwind: { fly: 1.15 },
  mud: { run: 0.9 },
  "gadget-fest": {},
  turbo: { run: TURBO, swim: TURBO, climb: TURBO, fly: TURBO },
};

/** Slack for floating point when a use or a charge ends on a section edge. */
const EPS = 1e-9;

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

/** The last cheer dash of a lane so far. */
export function latestDash(
  result: RaceResult,
  lane: number,
): CheerEvent | undefined {
  return result.events
    .filter((e): e is CheerEvent => e.type === "cheer" && e.lane === lane)
    .at(-1);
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

/** Race time at which a lane is `dist` metres along; the inverse of positionAt. */
export function timeAt(result: RaceResult, lane: number, dist: number): number {
  const { segments, finishTime } = racerFor(result, lane);
  if (dist <= 0) return 0;
  if (dist >= result.trackLength) return finishTime;
  let lo = 0;
  let hi = segments.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if ((segments[mid] as Segment).endDist <= dist) lo = mid + 1;
    else hi = mid;
  }
  const s = segments[lo] as Segment;
  return s.startTime + (dist - s.startDist) / s.speed;
}

interface RacerRun {
  racer: Omit<RacerResult, "place">;
  /** gadgetFire, gadgetEnd, quirk and cheer events for this racer. */
  ownEvents: RaceEvent[];
}

function simulateRacer(
  input: RaceInput,
  entry: RaceInput["entries"][number],
  sectionStarts: number[],
  config: SimConfig,
): RacerRun {
  const { track, seed } = input;
  const rng = createRng(hashSeed(seed, entry.lane, "wobble"));
  const segments: Segment[] = [];
  const sectionTimes: number[] = [];
  const ownEvents: RaceEvent[] = [];
  const gadget = entry.gadget;
  const quirkRng = createRng(hashSeed(seed, entry.lane, "quirk"));
  const boost = gadget
    ? gadget.boost * (input.rule === "gadget-fest" ? GADGET_FEST : 1)
    : 0;
  let time = 0;
  let usesFired = 0;
  let charged = !gadget || gadget.chargeSeconds <= 0;
  let chargedSeconds = 0;
  let running = false;
  let useRemaining = 0;
  let gadgetSaved = 0;
  let quirkSaved = 0;
  let cheerSaved = 0;
  /** Dashes asked for, and how many of them are done with. */
  const asked = (entry.cheers ?? [])
    .filter(Number.isFinite)
    .sort((a, b) => a - b);
  let ask = 0;
  /** Those that counted. What counts never depends on what is asked for later. */
  const dashes: number[] = [];
  const stretch = finalFrom(track);
  let dashing = false;
  let dashEnd = 0;
  const spots = asked.length ? perfectSpots(track) : [];
  const endUse = (cutShort: boolean) => {
    ownEvents.push({
      type: "gadgetEnd",
      time,
      lane: entry.lane,
      use: usesFired,
      cutShort,
    });
    running = false;
    useRemaining = 0;
  };
  track.sections.forEach((section, sectionIndex) => {
    const type = sectionType(section.kind);
    // In a relay the friend of this terrain races the section.
    const critter = entry.team?.[type.terrain] ?? entry.critter;
    const species = findSpecies(critter.speciesId);
    if (!species) throw new Error(`Unknown species ${critter.speciesId}`);
    const wobble = 1 + config.wobble * (rng.next() * 2 - 1);
    // Helpful quirks are rolled first; at most one fires.
    const quirk = species.quirks
      .filter((q) => q.terrain === type.terrain)
      .sort((a, b) => Number(b.helpful) - Number(a.helpful))
      .find(() => quirkRng.next() < config.quirkChance);
    const quirkFactor = !quirk
      ? 1
      : quirk.helpful
        ? QUIRK_HELPFUL
        : QUIRK_SILLY;
    if (quirk) {
      ownEvents.push({
        type: "quirk",
        time,
        lane: entry.lane,
        quirkId: quirk.id,
        helpful: quirk.helpful,
        sectionIndex,
      });
    }
    const ruleFactor = input.rule
      ? (RULE_SPEED[input.rule][type.terrain] ?? 1)
      : 1;
    const plainSpeed =
      type.baseSpeed *
      ruleFactor *
      quirkFactor *
      statFactor(critter.stats[type.terrain], track.cupCeiling, config) *
      leaningFactor(species, type.terrain) *
      wobble;
    const sectionStart = sectionStarts[sectionIndex] as number;
    const length = sectionLength(section);
    const matches = gadget?.terrains.includes(type.terrain) === true;
    // A running use ends when the racer enters terrain it does not work on.
    if (running && !matches) endUse(true);
    let offset = 0;
    let curDist = sectionStart;
    let sectionTime = 0;
    while (offset < length) {
      const remaining = length - offset;
      let segLen = remaining;
      let boosted = false;
      let useEnds = false;
      let chargeDone = false;
      if (matches && gadget) {
        if (!running && charged && usesFired < gadget.uses) {
          usesFired++;
          running = true;
          useRemaining = gadget.secondsPerUse;
          ownEvents.push({
            type: "gadgetFire",
            time,
            lane: entry.lane,
            use: usesFired,
          });
        }
        if (running) {
          boosted = true;
          const left = useRemaining * type.baseSpeed;
          if (left <= remaining + EPS) {
            segLen = Math.min(left, remaining);
            useEnds = true;
          }
        } else if (!charged) {
          const need = (gadget.chargeSeconds - chargedSeconds) * type.baseSpeed;
          if (need <= remaining + EPS) {
            segLen = Math.min(need, remaining);
            chargeDone = true;
          } else {
            chargedSeconds += segLen / type.baseSpeed;
          }
        }
      }
      const atEnd = segLen >= remaining;
      const endDist = atEnd
        ? sectionStart + length
        : sectionStart + offset + segLen;
      const speed = boosted ? plainSpeed * (1 + boost) : plainSpeed;
      // Cut in time where a dash starts or ends. Gadgets and sections go by
      // metres, so a dash runs on over their edges and moves none of them.
      for (;;) {
        let next = asked[ask];
        // Passes over what the rules refuse, without a cut in the segment.
        while (
          !dashing &&
          next !== undefined &&
          !(next > time + (endDist - curDist) / speed) &&
          !canCheer(
            dashes,
            next,
            curDist + Math.max(0, next - time) * speed >= stretch - 1e-6,
          )
        )
          next = asked[++ask];
        if (!dashing && next !== undefined && time >= next) {
          const final = isFinalNext(dashes);
          const sparks = final ? wholeSparks(entry.sparks) : 0;
          dashing = true;
          dashes.push(next);
          // Where it starts says how long it lasts: only the past counts.
          const perfect = spotAt(spots, curDist) !== null;
          const seconds = dashSeconds(perfect, final ? sparks : undefined);
          dashEnd = next + seconds;
          ownEvents.push({
            type: "cheer",
            time,
            lane: entry.lane,
            use: dashes.length,
            perfect,
            sparks,
            seconds,
          });
        }
        const v = dashing ? speed * (1 + CHEER_BOOST) : speed;
        const cut =
          next === undefined
            ? Number.POSITIVE_INFINITY
            : dashing
              ? dashEnd
              : next;
        const whole = (endDist - curDist) / v;
        const done = time + whole <= cut;
        const endTime = done ? time + whole : cut;
        const duration = endTime - time;
        if (duration > 0) {
          // All against the same ground at the same dash speed: quirks and
          // gadgets do not move segment distances.
          if (boosted) gadgetSaved += duration * boost;
          quirkSaved += duration * (quirkFactor - 1);
          if (dashing) cheerSaved += duration * CHEER_BOOST;
          const to = done ? endDist : curDist + duration * v;
          segments.push({
            startTime: time,
            endTime,
            startDist: curDist,
            endDist: to,
            speed: v,
            sectionIndex,
            gadgetActive: boosted,
            cheering: dashing,
          });
          sectionTime += duration;
          curDist = to;
        }
        time = endTime;
        if (endTime === cut && dashing) {
          dashing = false;
          ask++;
        }
        if (done) break;
      }
      offset = atEnd ? length : offset + segLen;
      if (chargeDone) charged = true;
      if (useEnds) endUse(false);
      else if (running) useRemaining -= segLen / type.baseSpeed;
    }
    sectionTimes.push(sectionTime);
  });
  if (running) endUse(true);
  return {
    racer: {
      lane: entry.lane,
      critterId: entry.critter.id,
      segments,
      sectionTimes,
      finishTime: time,
      gadgetSaved,
      gadgetUsesFired: usesFired,
      quirkSaved,
      cheerSaved,
    },
    ownEvents,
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
  const runs = entries.map((e) =>
    simulateRacer(input, e, sectionStarts, config),
  );
  const raw = runs.map((r) => r.racer);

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
  for (const [ri, r] of racers.entries()) {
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
    events.push(...(runs[ri] as RacerRun).ownEvents);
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
