/** Overtakes, push-ins, the finish swing and the strip (note 10, R1). */
import { describe, expect, it } from "vitest";
import { perfectSpots } from "../../src/core/cheers";
import { CUPS, cupRaceInput, PLAYER_LANE } from "../../src/core/cups";
import { gadgetAtLevel } from "../../src/core/gadgets";
import { positionAt, racerFor, simulateRace } from "../../src/core/simulation";
import type { Critter } from "../../src/core/types";
import { createPusher, PUSH_EVERY, PUSH_MAX } from "../../src/view/cameraPush";
import {
  RUN_OUT,
  runOut,
  SWING_SECONDS,
  swingPose,
} from "../../src/view/finishSwing";
import { hudSpots, hudState, stripFrac } from "../../src/view/hudState";
import { createPassWatch, PASS_FROM, type Pass } from "../../src/view/passes";
import { rivalToWatch } from "../../src/view/rival";

const player: Critter = {
  id: "player",
  name: "Player",
  speciesId: "fox",
  colour: "#888888",
  stats: { run: 45, swim: 45, climb: 45, fly: 45 },
};
const race = (n: number, cheers: number[] = []) => {
  const input = cupRaceInput(
    n % CUPS.length,
    n % 5,
    player,
    gadgetAtLevel("puff-floaties", 2),
    n,
  );
  const mine = input.entries.find((e) => e.lane === PLAYER_LANE);
  if (mine) mine.cheers = cheers;
  return simulateRace(input);
};
const DT = 1 / 60;

describe("overtakes", () => {
  it("add up to the place you end in, and do not flicker", () => {
    let seen = 0;
    for (let n = 0; n < 20; n++) {
      const result = race(n);
      const watch = createPassWatch(PLAYER_LANE);
      const end = racerFor(result, PLAYER_LANE).finishTime;
      const last = new Map<number, Pass>();
      let ledAt = -10;
      for (let t = DT; t < end; t += DT) {
        const pass = watch.update(result, t);
        if (!pass) continue;
        seen++;
        expect(t).toBeGreaterThanOrEqual(PASS_FROM);
        // The same rival is news again only the other way round.
        expect(last.get(pass.lane)?.up).not.toBe(pass.up);
        last.set(pass.lane, pass);
        const gap =
          positionAt(result, PLAYER_LANE, t) - positionAt(result, pass.lane, t);
        expect(Math.sign(gap)).toBe(pass.up ? 1 : -1);
        if (!pass.first) continue;
        expect(pass).toMatchObject({ up: true, place: 1 });
        expect(t - ledAt).toBeGreaterThanOrEqual(5);
        ledAt = t;
      }
    }
    expect(seen).toBeGreaterThan(20);
  });
});

describe("push-ins", () => {
  it("never come in quick succession, and never go too far", () => {
    const pusher = createPusher();
    const starts: number[] = [];
    let before = 0;
    for (let t = 0; t < 30; t += DT) {
      if (pusher.start("perfect")) starts.push(t);
      pusher.update(DT, t > 15);
      expect(pusher.value).toBeLessThanOrEqual(PUSH_MAX);
      // Eased: no jump from one frame to the next.
      expect(Math.abs(pusher.value - before)).toBeLessThan(0.012);
      before = pusher.value;
    }
    for (let i = 1; i < starts.length; i++)
      expect(
        (starts[i] as number) - (starts[i - 1] as number),
      ).toBeGreaterThanOrEqual(PUSH_EVERY - DT);
  });

  it("go back to nothing", () => {
    const pusher = createPusher();
    pusher.start("dash");
    for (let t = 0; t < 8; t += DT) pusher.update(DT, false);
    expect(pusher.value).toBeLessThan(0.001);
  });
});

describe("the rival to watch", () => {
  it("is the one right ahead, or behind when you lead", () => {
    let led = 0;
    for (let n = 0; n < 12; n++) {
      const result = race(n);
      const end = racerFor(result, PLAYER_LANE).finishTime;
      for (let t = 1; t < end; t += 0.5) {
        const me = positionAt(result, PLAYER_LANE, t);
        const gaps = result.racers
          .filter((r) => r.lane !== PLAYER_LANE)
          .map((r) => positionAt(result, r.lane, t) - me);
        const ahead = gaps.filter((g) => g > 0);
        const want = ahead.length ? Math.min(...ahead) : Math.max(...gaps);
        if (!ahead.length) led++;
        expect(rivalToWatch(result, PLAYER_LANE, t)?.metres).toBeCloseTo(want);
      }
    }
    expect(led).toBeGreaterThan(0);
  });

  it("is neck and neck under a fifth of a second, with some slack", () => {
    const result = race(3);
    const end = racerFor(result, PLAYER_LANE).finishTime;
    let slack = 0;
    for (let t = 0.1; t < end; t += 0.05) {
      const now = hudState(result, PLAYER_LANE, t).rival;
      const kept = hudState(result, PLAYER_LANE, t, [], true).rival;
      expect(now?.neck).toBe((now?.gap ?? 1) < 0.2);
      expect(kept?.neck).toBe((kept?.gap ?? 1) < 0.3);
      if (kept?.neck && !now?.neck) slack++;
    }
    expect(slack).toBeGreaterThan(0);
  });
});

describe("the strip", () => {
  it("puts a face on the block of the section it is in", () => {
    const result = race(7);
    const { sections } = hudState(result, PLAYER_LANE, 0);
    result.sectionStarts.forEach((d, i) => {
      expect(stripFrac(result, d)).toBeCloseTo(sections[i]?.frac0 ?? -1, 9);
    });
    expect(stripFrac(result, result.trackLength)).toBeCloseTo(1, 9);
  });

  it("marks every spot", () => {
    const result = race(7);
    const marks = hudSpots(result);
    expect(marks.map((m) => m.kind)).toEqual(
      perfectSpots(result.input.track).map((s) => s.kind),
    );
    for (const m of marks) expect(m.frac1).toBeGreaterThan(m.frac0);
  });
});

describe("the finish swing", () => {
  const from = { x: 5, y: 12, z: 9, aimX: 0, aimY: 1, aimZ: -2 };
  const feet = { x: 0, y: 0, z: 0 };

  it.each([412 / 839, 800 / 1280, 839 / 412])(
    "goes smoothly from the race shot to the front (%s)",
    (aspect) => {
      const start = swingPose(0, from, feet, aspect);
      for (const k of ["x", "y", "z", "aimX", "aimY", "aimZ"] as const)
        expect(start[k]).toBeCloseTo(from[k], 9);
      let before = start;
      for (let t = DT; t <= SWING_SECONDS + 1; t += DT) {
        const p = swingPose(t, from, feet, aspect);
        const step = Math.hypot(p.x - before.x, p.y - before.y, p.z - before.z);
        expect(step).toBeLessThan(0.4);
        expect(p.y).toBeGreaterThan(0.5);
        before = p;
      }
      // Critters face away from the race camera, so the front is at -z.
      expect(before.z).toBeLessThan(-3);
      expect(swingPose(99, from, feet, aspect)).toEqual(before);
    },
  );

  it("runs on a little past the line and stops", () => {
    expect(runOut(-1)).toBe(0);
    expect(runOut(5)).toBe(RUN_OUT);
    for (let t = 0; t < 1; t += 0.1)
      expect(runOut(t + 0.1)).toBeGreaterThanOrEqual(runOut(t));
  });
});
