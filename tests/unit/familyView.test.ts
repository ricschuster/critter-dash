import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { CUPS, PLAYER_LANE } from "../../src/core/cups";
import { positionAt, racerFor, simulateRace } from "../../src/core/simulation";
import type { Focus } from "../../src/view/cameraDirector";
import { CRITTER_MID } from "../../src/view/critterModels";
import {
  bestLane,
  FAMILY_COLOURS,
  raceOrder,
  stackUp,
} from "../../src/view/family";
import { type FamilyFace, familyRow, hudState } from "../../src/view/hudState";
import { createRaceCamera } from "../../src/view/raceCamera";
import {
  buildRaceInput,
  parseRaceOptions,
  reviewPlayers,
} from "../../src/view/raceOptions";
import { buildTrackPath, laneX } from "../../src/view/trackPath";

describe("family colours", () => {
  it("are six different ones", () => {
    expect(new Set(FAMILY_COLOURS).size).toBe(6);
  });
  it("ring the players' faces on the strip", () => {
    const opts = parseRaceOptions("family=3");
    const result = simulateRace(buildRaceInput(opts, 7));
    const state = hudState(result, PLAYER_LANE, 3, reviewPlayers(opts));
    expect(state.racers.filter((r) => r.ring)).toHaveLength(3);
    expect(state.racers.find((r) => r.lane === PLAYER_LANE)?.ring).toBe(
      FAMILY_COLOURS[0],
    );
    // Nobody is "you".
    expect(state.racers.some((r) => r.mine)).toBe(false);
  });
});

/** A race of a family of `n` that is about even. */
const familyRace = (n: number, seed: number) => {
  const opts = parseRaceOptions(`family=${n}`);
  const track = CUPS[seed % 6]?.races[(seed >> 1) % 5]?.track;
  const input = buildRaceInput(opts, seed);
  const even = { run: 40, swim: 40, climb: 40, fly: 40 };
  const result = simulateRace({
    ...input,
    track: { ...(track ?? input.track), cupCeiling: 60 },
    entries: input.entries.map((e) => ({
      ...e,
      critter: { ...e.critter, stats: even },
    })),
  });
  return { result, players: reviewPlayers(opts) };
};

describe("the row of faces", () => {
  it("is in race order, with places among all six", () => {
    const { result, players } = familyRace(4, 7);
    const end = Math.max(...result.racers.map((r) => r.finishTime));
    for (let t = 0.5; t < end + 1; t += 0.5) {
      const row = familyRow(result, players, t);
      expect(row).toHaveLength(4);
      row.slice(1).forEach((f, i) => {
        const front = row[i] as FamilyFace;
        expect(f.place).toBeGreaterThan(front.place);
        expect(positionAt(result, front.lane, t)).toBeGreaterThanOrEqual(
          positionAt(result, f.lane, t),
        );
      });
    }
    for (const f of familyRow(result, players, end)) {
      expect(f.home).toBe(true);
      expect(f.place).toBe(racerFor(result, f.lane).place);
    }
  });
});

describe("the camera of a family race", () => {
  it.each([
    ["small phone upright", 360 / 640],
    ["phone sideways", 915 / 412],
    ["tablet", 1280 / 800],
  ])("has the first of the family in the picture on a %s", (_, aspect) => {
    let frames = 0;
    let first = 0;
    let all = 0;
    for (let seed = 1; seed <= 15; seed++) {
      const { result, players } = familyRace(2 + (seed % 5), seed);
      const lanes = players.map((p) => p.lane);
      const path = buildTrackPath(result.input.track);
      let t = 0;
      const spot = (lane: number) => {
        const dist = positionAt(result, lane, t);
        const { y, z } = path.pointAt(dist);
        return { x: laneX(lane), y, z, dist };
      };
      const family = () => raceOrder(result, lanes, t).map(spot);
      const race = createRaceCamera(
        path,
        () => family()[0] as Focus,
        undefined,
        undefined,
        family,
      );
      race.resize(aspect * 1000, 1000);
      const seen = (lane: number) => {
        const { x, y, z } = spot(lane);
        race.camera.updateMatrixWorld();
        const at = new Vector3(x, y + CRITTER_MID, z).project(race.camera);
        return Math.abs(at.x) < 0.95 && Math.abs(at.y) < 0.92;
      };
      const best = bestLane(result, lanes);
      const line = racerFor(result, best).finishTime;
      for (t = 0.05; t < line; t += 0.05) {
        race.update(t, 0.05);
        const order = raceOrder(result, lanes, t);
        frames++;
        if (seen(order[0] as number)) first++;
        if (lanes.every(seen)) all++;
      }
      t = line;
      expect(seen(best)).toBe(true);
    }
    expect(first / frames).toBeGreaterThan(0.99);
    expect(all / frames).toBeGreaterThan(0.45);
  });
});

describe("name tags", () => {
  const box = { x: 0, y: 0, w: 2, h: 1 };
  it("stay put when they are apart", () => {
    expect(stackUp([box, { ...box, x: 2.1 }, { ...box, y: -1.5 }])).toEqual([
      0, 0, 0,
    ]);
  });
  it("push later ones up until none overlaps", () => {
    expect(stackUp([box, box, { ...box, x: 1 }])).toEqual([0, 1, 2]);
  });
});

describe("review options", () => {
  it("reads relay and family", () => {
    expect(parseRaceOptions("relay&family=3")).toMatchObject({
      relay: true,
      family: 3,
    });
    for (const q of ["", "relay=0", "family=1", "family=7", "family=x"]) {
      const o = parseRaceOptions(q);
      expect(o.relay).toBeUndefined();
      expect(o.family).toBeUndefined();
    }
  });
  it("makes up players with names, yours first", () => {
    const players = reviewPlayers(parseRaceOptions("family=6"));
    expect(players[0]?.lane).toBe(PLAYER_LANE);
    expect(new Set(players.map((p) => p.lane)).size).toBe(6);
  });
  it("makes up teams whose first friend starts", () => {
    const input = buildRaceInput(parseRaceOptions("relay&family=2"), 7);
    for (const e of input.entries) expect(e.critter).toBe(e.team?.run);
    expect(input.entries.filter((e) => e.gadget)).toHaveLength(2);
  });
});
