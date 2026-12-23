/** Nobody and nothing stands in the finish close-up (note 10, S2). */
import { describe, expect, it } from "vitest";
import { findSpecies } from "../../src/core/critters";
import {
  CUPS,
  cupRaceInput,
  leanedStats,
  PLAYER_LANE,
} from "../../src/core/cups";
import { positionAt, racerFor, simulateRace } from "../../src/core/simulation";
import type { RaceResult, Species, Track } from "../../src/core/types";
import {
  GATE,
  inTheWay,
  runOn,
  runOut,
  SWING_AFTER,
  SWING_SECONDS,
  swingPose,
} from "../../src/view/finishSwing";
import { photoSpan, playRate } from "../../src/view/photoFinish";
import {
  type CameraPose,
  createRaceCamera,
  inPicture,
  NEAR_HIDE,
  sightClear,
  surfaceTable,
  type Vec,
} from "../../src/view/raceCamera";
import { nearestRival } from "../../src/view/rival";
import { buildTrackPath, LANE_COUNT, laneX } from "../../src/view/trackPath";

const DT = 1 / 30;
/** Feet, middle and head of the critter (metres). */
const HEIGHTS = [0.6, 1, 1.7];

/** One finish of this race for every place that some skill leads to. */
function finishes(cup: number, race: number): RaceResult[] {
  const species = findSpecies("frog") as Species;
  const byPlace = new Map<number, RaceResult>();
  for (let share = 0.3; share < 1; share += 0.04) {
    const stats = leanedStats(species, share, (CUPS[cup]?.ceiling ?? 0) || 1);
    const me = {
      id: "me",
      name: "Me",
      speciesId: species.id,
      colour: species.colour,
      stats,
    };
    const result = simulateRace(cupRaceInput(cup, race, me, null, 1));
    byPlace.set(racerFor(result, PLAYER_LANE).place, result);
  }
  return [...byPlace.values()];
}

/** What spoils the picture, from the line until the results; "" when nothing. */
function spoiledBy(result: RaceResult, aspect: number): string {
  const path = buildTrackPath(result.input.track);
  const surface = surfaceTable(path.points);
  const { finishTime } = racerFor(result, PLAYER_LANE);
  const swingAt = Math.max(
    finishTime + SWING_AFTER,
    photoSpan(result, PLAYER_LANE)?.to ?? 0,
  );
  let time = finishTime - 2;
  const spot = (lane: number) => {
    const dist = positionAt(result, lane, time);
    const { y, z } = path.pointAt(dist);
    return { x: laneX(lane), y, z, dist };
  };
  const director = createRaceCamera(
    path,
    () => spot(PLAYER_LANE),
    () => {
      const near = nearestRival(result, PLAYER_LANE, time);
      return near && { ...spot(near.lane), seconds: near.seconds };
    },
  );
  director.resize(aspect * 1000, 1000);
  const { camera } = director;
  let swing = 0;
  let from: CameraPose | null = null;
  for (; time < finishTime + 3.8; ) {
    time += DT * playRate(result, PLAYER_LANE, time);
    director.update(time, DT);
    if (time < finishTime) continue;
    const feet = spot(PLAYER_LANE);
    feet.z -= runOut(time - finishTime) + runOn(swing);
    const { x, y, z } = camera.position;
    camera.updateMatrixWorld();
    const e = camera.matrixWorld.elements as unknown as number[];
    const far = Math.hypot(x - feet.x, y - feet.y, z - feet.z);
    const now = {
      x,
      y,
      z,
      aimX: x - (e[8] ?? 0) * far,
      aimY: y - (e[9] ?? 0) * far,
      aimZ: z - (e[10] ?? 0) * far,
    };
    if (time >= swingAt) {
      from ??= now;
      swing += DT;
    }
    const pose = from ? swingPose(swing, from, feet, aspect) : now;
    for (const h of HEIGHTS) {
      const point: Vec = { x: feet.x, y: feet.y + h, z: feet.z };
      const at = inPicture(pose, point, aspect);
      if (Math.max(Math.abs(at.x), Math.abs(at.y)) > 0.95) return "edge";
      if (!sightClear(pose, point, surface, 0.05)) return "ground";
      const gate = spot(PLAYER_LANE).z - GATE.past;
      if ((pose.z - gate) * (point.z - gate) < 0 && time >= swingAt) {
        const u = (gate - pose.z) / (point.z - pose.z);
        const up = pose.y + (point.y - pose.y) * u - feet.y;
        if (up > GATE.height - GATE.flags && up < GATE.height + 0.9)
          return "gate";
      }
      for (const { lane } of result.racers) {
        const p = spot(lane);
        const near = Math.hypot(pose.x - p.x, pose.y - p.y, pose.z - p.z);
        if (lane === PLAYER_LANE || near < NEAR_HIDE) continue;
        if (inTheWay(pose, point, p, 0.75, 2.2)) return `lane ${lane}`;
      }
    }
  }
  return "";
}

describe.each(CUPS.map((c, i) => [c.name, i] as const))(
  "every finish of the %s",
  (_name, cup) => {
    it("has your critter in the open and in the picture", () => {
      const spoiled: string[] = [];
      let seen = 0;
      for (let race = 0; race < 5; race++)
        for (const result of finishes(cup, race))
          for (const aspect of [412 / 839, 800 / 1280, 839 / 412]) {
            seen++;
            const by = spoiledBy(result, aspect);
            if (by)
              spoiled.push(
                `${result.input.track.id} #${racerFor(result, PLAYER_LANE).place} ${aspect.toFixed(1)}: ${by}`,
              );
          }
      expect(seen).toBeGreaterThan(45);
      expect(spoiled).toEqual([]);
    });
  },
);

describe("the close-up of a family's winner", () => {
  const path = buildTrackPath(CUPS[0]?.races[0]?.track as Track);
  const line = path.pointAt(path.length);
  const lanes = Array.from({ length: LANE_COUNT }, (_, lane) => lane);
  const spot = (lane: number) => ({
    x: laneX(lane),
    y: line.y,
    z: line.z,
    dist: path.length,
  });

  describe.each([
    ["phone upright", 360 / 640],
    ["phone sideways", 640 / 360],
    ["tablet", 1280 / 800],
  ])("on a %s", (_, aspect) => {
    it.each(lanes)(
      "keeps off its body and has it in the picture (lane %i)",
      (hero) => {
        const family = [hero, ...lanes.filter((l) => l !== hero)].map(spot);
        const race = createRaceCamera(
          path,
          () => spot(hero),
          undefined,
          undefined,
          () => family,
        );
        race.resize(aspect * 1000, 1000);
        for (let t = 0; t < 2; t += DT) race.update(t, DT);
        const { x, y, z } = race.camera.position;
        const feet = spot(hero);
        const from = { x, y, z, aimX: feet.x, aimY: feet.y + 1, aimZ: feet.z };
        for (let t = 0; t <= SWING_SECONDS + 1; t += DT) {
          const at = { ...feet, z: feet.z - runOut(9) - runOn(t) };
          const pose = swingPose(t, from, at, aspect);
          // From the middle of its body, which is about a metre to each side.
          const off = Math.hypot(
            pose.x - at.x,
            pose.y - at.y - 1,
            pose.z - at.z,
          );
          expect(off).toBeGreaterThan(3.5);
          for (const h of HEIGHTS) {
            const p = inPicture(pose, { ...at, y: at.y + h }, aspect);
            expect(Math.max(Math.abs(p.x), Math.abs(p.y))).toBeLessThan(0.95);
          }
        }
      },
    );
  });
});

describe("in the way", () => {
  const camera = { x: 0, y: 1, z: 6 };
  const face = { x: 0, y: 1, z: 0 };
  it("is who stands between, not who is beside, behind or below", () => {
    expect(inTheWay(camera, face, { x: 0.3, y: 0, z: 3 })).toBe(true);
    expect(inTheWay(camera, face, { x: 1.6, y: 0, z: 3 })).toBe(false);
    expect(inTheWay(camera, face, { x: 0.3, y: 0, z: -3 })).toBe(false);
    expect(inTheWay(camera, face, { x: 0.3, y: -4, z: 3 })).toBe(false);
  });
});
