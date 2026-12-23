/**
 * What touches is taken (docs/design/11_playtest_wishes.md, G). The sizes here
 * are those of the drawn models, measured apart from the rules: a critter is
 * about 1.3 m wide and 2 m from nose to tail, an acorn with its rim about 1 m
 * wide, golden acorns and magnets more.
 */
import { describe, expect, it } from "vitest";
import { TERRAINS } from "../../src/core/critters";
import {
  createRun,
  FIXED_DT,
  type RunState,
  stepRun,
} from "../../src/core/training";
import { CHASE_NEAR } from "../../src/core/training/chase";
import type { Pickup, PickupKind } from "../../src/core/training/course";
import { PICKUP_REACH } from "../../src/core/training/run";
import { LEAP_LENGTH, leapHeight } from "../../src/core/training/twists";
import type { Terrain } from "../../src/core/types";

const HALF_WIDTH = 0.65;
const HALF_LENGTH = 1;
/** Half the drawn size of a pickup, without its glow. */
const DRAWN: Record<PickupKind, number> = {
  acorn: 0.45,
  golden: 0.75,
  magnet: 0.65,
};
const KINDS = Object.keys(DRAWN) as PickupKind[];
const AT = 8;

function bare(
  terrain: Terrain,
  pickups: Omit<Pickup, "id">[],
  pad?: number,
): RunState {
  const state = createRun(1, terrain);
  const { course } = state;
  course.pickups = pickups.map((p, id) => ({ ...p, id }));
  course.obstacles = [];
  course.cones = [];
  course.currents = [];
  course.rings = [];
  course.pads = pad === undefined ? [] : [{ x: 0, distance: pad }];
  state.cones = [];
  state.collected = pickups.map(() => false);
  return state;
}

const step = (state: RunState, steer = 0) => stepRun(state, steer, FIXED_DT);

/**
 * One step with the critter `aside` metres beside a pickup that is `when`
 * metres ahead of it at the end of the step (behind it if negative).
 */
function touches(
  terrain: Terrain,
  kind: PickupKind,
  aside: number,
  when: number,
): boolean {
  const state = bare(terrain, [{ kind, x: 0, distance: AT }]);
  state.x = state.targetX = aside;
  state.distance = AT - when - state.speed * FIXED_DT;
  step(state);
  return state.collected[0] as boolean;
}

describe("what touches is taken", () => {
  it.each(TERRAINS)("takes all that visibly overlaps (%s)", (terrain) => {
    for (const kind of KINDS) {
      // At least a good part of the smaller half shows as overlap.
      const side = HALF_WIDTH + DRAWN[kind] * 0.7;
      const along = HALF_LENGTH + DRAWN[kind] * 0.5;
      for (let aside = -side; aside <= side; aside += side / 8)
        for (let when = -along; when <= along; when += along / 8)
          expect(
            touches(terrain, kind, aside, when),
            `${kind} ${aside.toFixed(2)} ${when.toFixed(2)}`,
          ).toBe(true);
    }
  });

  it.each(TERRAINS)("leaves what is clearly apart (%s)", (terrain) => {
    for (const kind of KINDS) {
      const side = HALF_WIDTH + DRAWN[kind] + 0.05;
      const along = HALF_LENGTH + DRAWN[kind] + 0.25;
      for (const s of [-1, 1]) {
        for (let when = -2; when <= 2; when += 0.25)
          expect(touches(terrain, kind, s * side, when), kind).toBe(false);
        for (let aside = -side; aside <= side; aside += side / 4)
          expect(touches(terrain, kind, aside, s * along), kind).toBe(false);
      }
    }
  });

  it.each(TERRAINS)("takes one swiped into past the nose (%s)", (terrain) => {
    const state = bare(terrain, [{ kind: "acorn", x: 2, distance: AT }]);
    while (state.distance < AT) step(state);
    expect(state.points).toBe(0);
    while (state.distance < AT + 1.2) step(state, 0.2);
    expect(state.points).toBe(1);
  });

  it("takes in a leap what the critter touches up and down", () => {
    const pad = 4;
    const top = pad + LEAP_LENGTH / 2;
    const high = leapHeight(LEAP_LENGTH / 2);
    const one = (distance: number, h: number, from?: number) => {
      const state = bare("run", [{ kind: "acorn", x: 0, distance, h }], from);
      while (state.distance < distance + 3) step(state);
      return state.points;
    };
    expect(one(top, high, pad)).toBe(1);
    expect(one(top, high - 1, pad)).toBe(1);
    expect(one(top, high - 1.8, pad)).toBe(0);
    expect(one(top, high + 1.8, pad)).toBe(0);
    // Not from the ground, and not an acorn on the ground from up there.
    expect(one(top, high)).toBe(0);
    expect(one(top, 0, pad)).toBe(0);
  });

  it("breaks the line only when the acorn has wholly passed", () => {
    const state = bare("run", [
      { kind: "acorn", x: 0, distance: 5 },
      { kind: "acorn", x: 3, distance: AT },
    ]);
    const { along } = PICKUP_REACH.acorn;
    while (state.distance + state.speed * FIXED_DT <= AT + along) step(state);
    expect(state.streak).toBe(1);
    step(state);
    expect(state.streak).toBe(0);
  });

  it("has every acorn dropped before the chaser can touch it", () => {
    // A dropped acorn is in the air for 3.2 m of the friend's way.
    for (const kind of KINDS)
      expect(CHASE_NEAR - 3.2).toBeGreaterThan(PICKUP_REACH[kind].along);
  });
});
