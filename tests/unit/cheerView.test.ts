/** What the race shows of cheering and of rivals nearby. */
import { Vector3 } from "three";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CUPS, cupRaceInput, PLAYER_LANE } from "../../src/core/cups";
import { gadgetAtLevel } from "../../src/core/gadgets";
import { positionAt, racerFor, simulateRace } from "../../src/core/simulation";
import type { Critter, RaceResult } from "../../src/core/types";
import {
  CHEER_TAPS,
  dashLeft,
  EMPTY_METER,
  fillAt,
  isLoaded,
  SPARK_TAPS,
  sparkLights,
  sparksOf,
  tapMeter,
} from "../../src/view/cheerMeter";
import { CRITTER_MID } from "../../src/view/critterModels";
import {
  PHOTO_GAP,
  PHOTO_RATE,
  photoSpan,
  playRate,
} from "../../src/view/photoFinish";
import {
  CHASE_IN,
  COMPANY_IN,
  createRaceCamera,
  inPicture,
} from "../../src/view/raceCamera";
import { nearestRival } from "../../src/view/rival";
import { buildTrackPath, laneX } from "../../src/view/trackPath";

const player = (value: number): Critter => ({
  id: "player",
  name: "Player",
  speciesId: "fox",
  colour: "#888888",
  stats: { run: value, swim: value, climb: value, fly: value },
});
const final = (cup: number, seed: number, skill = 0.75) =>
  simulateRace(
    cupRaceInput(
      cup,
      4,
      player(skill * (CUPS[cup]?.ceiling ?? 0)),
      gadgetAtLevel("puff-floaties", 2),
      seed,
    ),
  );

/** Taps every `every` seconds from `from` on; the times of the dashes. */
function mash(every: number, from = 0, until = 40, dashes: number[] = []) {
  let meter = EMPTY_METER;
  const all = [...dashes];
  let taps = 0;
  for (let t = from; t < until; t += every) {
    taps++;
    const next = tapMeter(meter, all, t);
    meter = next.meter;
    if (next.dash) all.push(t);
  }
  return { dashes: all, taps };
}

describe("the cheer meter", () => {
  it("is full after eight taps, also from slow little fingers", () => {
    for (const every of [0.05, 0.2, 0.6]) {
      const { dashes } = mash(every, 1, 1 + every * (CHEER_TAPS - 0.5));
      expect(dashes).toHaveLength(1);
      expect(mash(every, 1, 1 + every * (CHEER_TAPS - 1.5)).dashes).toEqual([]);
    }
  });

  it("drains from full to empty in about four seconds", () => {
    const meter = { fill: 1, at: 10, extra: 0 };
    expect(fillAt(meter, [], 10.5)).toBe(1);
    expect(fillAt(meter, [], 12.7)).toBeCloseTo(0.5);
    expect(fillAt(meter, [], 15)).toBe(0);
  });

  it("gives three dashes at most, five seconds apart, and all of them legal", () => {
    const { dashes } = mash(0.12);
    expect(dashes).toHaveLength(3);
    for (let i = 1; i < 3; i++) {
      const gap = (dashes[i] as number) - (dashes[i - 1] as number);
      expect(gap).toBeGreaterThanOrEqual(5);
      // Full as soon as it may be, when the taps go on.
      expect(gap).toBeLessThan(5.3);
    }
  });

  it("is never full while no dash is allowed", () => {
    expect(fillAt({ fill: 1, at: 4, extra: 0 }, [1], 4)).toBeLessThan(0.5);
    expect(fillAt({ fill: 1, at: 5.9, extra: 0 }, [1], 5.9)).toBeLessThan(1);
    expect(fillAt({ fill: 1, at: 30, extra: 0 }, [1, 7, 14], 30)).toBe(0);
  });

  it("loads the Final Dash and keeps it for the last stretch", () => {
    const two = [1, 7];
    let meter = EMPTY_METER;
    for (let t = 12; t < 14; t += 0.2) {
      const next = tapMeter(meter, two, t, undefined, false);
      expect(next.dash).toBe(false);
      meter = next.meter;
    }
    expect(isLoaded(meter, two)).toBe(true);
    // No drain, and the first tap in the stretch is enough.
    expect(fillAt(meter, two, 25)).toBe(1);
    expect(tapMeter(meter, two, 25, undefined, true).dash).toBe(true);
  });

  it("lights a spark for every few taps while the Final Dash waits", () => {
    const two = [1, 7];
    let meter = { fill: 1, at: 14, extra: 0 };
    const seen: number[] = [];
    for (let i = 0; i < 15; i++) {
      meter = tapMeter(meter, two, 14 + i / 5, undefined, false).meter;
      seen.push(sparksOf(meter));
      // Every single tap shows, until all of them are lit.
      const light = sparkLights(meter).reduce((a, b) => a + b, 0);
      expect(light).toBeCloseTo(Math.min(3, (i + 1) / SPARK_TAPS));
    }
    expect(seen.slice(0, 5)).toEqual([0, 0, 0, 1, 1]);
    expect(seen.at(-1)).toBe(3);
    // They wait with it, and are gone with the dash.
    expect(isLoaded(meter, two)).toBe(true);
    const off = tapMeter(meter, two, 25, undefined, true);
    expect(off.dash).toBe(true);
    expect(sparksOf(off.meter)).toBe(0);
    // Before that a tap lights none.
    expect(sparksOf(tapMeter(EMPTY_METER, [1], 9).meter)).toBe(0);
  });

  it("shows how much of a dash is left", () => {
    expect(dashLeft([], 3)).toBe(0);
    expect(dashLeft([3], 3)).toBe(1);
    expect(dashLeft([3], 4)).toBeCloseTo(0.5);
    expect(dashLeft([3], 6)).toBe(0);
  });
});

describe("the nearest rival", () => {
  const result = final(1, 3);
  const { finishTime } = racerFor(result, PLAYER_LANE);

  it("is the nearest one, with the seconds one is behind the other", () => {
    for (let t = 1; t < finishTime; t += 0.5) {
      const near = nearestRival(result, PLAYER_LANE, t);
      if (!near) throw new Error("alone");
      const me = positionAt(result, PLAYER_LANE, t);
      const all = result.racers
        .filter((r) => r.lane !== PLAYER_LANE)
        .map((r) => Math.abs(positionAt(result, r.lane, t) - me));
      expect(Math.abs(near.metres)).toBeCloseTo(Math.min(...all), 9);
      const [back, front] =
        near.metres > 0 ? [PLAYER_LANE, near.lane] : [near.lane, PLAYER_LANE];
      expect(positionAt(result, front, t - near.seconds)).toBeCloseTo(
        positionAt(result, back, t),
        6,
      );
    }
  });

  it("keeps the one it shows while another is hardly nearer", () => {
    const changes = (keeps: boolean) => {
      let lane: number | null = null;
      let n = 0;
      for (let t = 0.1; t < finishTime; t += 0.05) {
        const next = nearestRival(result, PLAYER_LANE, t, keeps ? lane : null);
        if (next && next.lane !== lane) n++;
        lane = next?.lane ?? null;
      }
      return n;
    };
    expect(changes(true)).toBeLessThan(changes(false));
  });

  it("is nobody before the start and after the finish", () => {
    expect(nearestRival(result, PLAYER_LANE, 0)).toBeNull();
    expect(nearestRival(result, PLAYER_LANE, finishTime)).toBeNull();
  });
});

describe("a photo finish", () => {
  const races = Array.from({ length: 60 }, (_, i) => final(i % 6, i));
  const gapOf = (r: RaceResult) => {
    const mine = racerFor(r, PLAYER_LANE).finishTime;
    return Math.min(
      ...r.racers
        .filter((o) => o.lane !== PLAYER_LANE)
        .map((o) => Math.abs(o.finishTime - mine)),
    );
  };

  it("slows about a second around both finishes, and only when close", () => {
    let close = 0;
    for (const r of races) {
      const span = photoSpan(r, PLAYER_LANE);
      const mine = racerFor(r, PLAYER_LANE).finishTime;
      expect(span !== null).toBe(gapOf(r) <= PHOTO_GAP);
      expect(playRate(r, PLAYER_LANE, mine / 2)).toBe(1);
      if (!span) continue;
      close++;
      expect((span.to - span.from) / PHOTO_RATE).toBeCloseTo(1.05, 1);
      expect(playRate(r, PLAYER_LANE, mine)).toBe(PHOTO_RATE);
      expect(playRate(r, PLAYER_LANE, span.to)).toBe(1);
    }
    expect(close).toBeGreaterThan(5);
    expect(close).toBeLessThan(races.length);
  });
});

/**
 * Share of the time with a rival within 12 m, or chasing within CHASE_IN
 * seconds, in which it can be seen.
 */
function seenShare(aspect: number, company: boolean, skill?: number) {
  let near = 0;
  let seen = 0;
  let mineSeen = 0;
  let frames = 0;
  for (let n = 0; n < 12; n++) {
    const result = final(n % 6, 50 + n, skill);
    const path = buildTrackPath(result.input.track);
    const spot = (lane: number, t: number) => {
      const dist = positionAt(result, lane, t);
      const p = path.pointAt(dist);
      return { x: laneX(lane), y: p.y, z: p.z, dist };
    };
    let time = 0;
    let lane: number | null = null;
    let seconds = 0;
    const race = createRaceCamera(
      path,
      () => spot(PLAYER_LANE, time),
      () =>
        company && lane !== null ? { ...spot(lane, time), seconds } : null,
    );
    race.resize(aspect * 1000, 1000);
    const { finishTime } = racerFor(result, PLAYER_LANE);
    for (time = 0.05; time < finishTime; time += 0.05) {
      const rival = nearestRival(result, PLAYER_LANE, time, lane);
      lane = rival?.lane ?? null;
      seconds = rival?.seconds ?? 0;
      race.update(time, 0.05);
      race.camera.updateMatrixWorld();
      const visible = (l: number) => {
        const s = spot(l, time);
        const v = new Vector3(s.x, s.y + CRITTER_MID, s.z).project(race.camera);
        return Math.abs(v.x) < 0.95 && Math.abs(v.y) < 0.9;
      };
      frames++;
      if (visible(PLAYER_LANE)) mineSeen++;
      if (!rival) continue;
      const chased = rival.metres < 0 && rival.seconds <= CHASE_IN;
      if (!chased && Math.abs(rival.metres) > COMPANY_IN) continue;
      near++;
      if (visible(rival.lane)) seen++;
    }
  }
  return { seen: seen / near, mine: mineSeen / frames };
}

describe("the camera with company", () => {
  it.each([
    ["phone upright", 390 / 844],
    ["phone sideways", 844 / 390],
    ["tablet", 1200 / 1920],
  ])("shows the rival on a %s", (_, aspect) => {
    const before = seenShare(aspect, false);
    const after = seenShare(aspect, true);
    expect(after.seen).toBeGreaterThan(0.93);
    expect(after.seen).toBeGreaterThanOrEqual(before.seen);
    expect(after.mine).toBe(1);
    // A strong critter leads most of the time.
    const leading = seenShare(aspect, true, 1);
    expect(leading.seen).toBeGreaterThan(0.93);
    expect(leading.mine).toBe(1);
  });

  it("agrees with the real camera about what is in the picture", () => {
    const path = buildTrackPath(CUPS[0]?.races[0]?.track as never);
    const race = createRaceCamera(path, () => ({ x: 0, y: 0, z: 0, dist: 0 }));
    race.resize(500, 1000);
    race.update(0, 0);
    race.camera.updateMatrixWorld();
    const c = race.camera.position;
    const d = race.camera.getWorldDirection(new Vector3());
    const pose = {
      x: c.x,
      y: c.y,
      z: c.z,
      aimX: c.x + d.x * 9,
      aimY: c.y + d.y * 9,
      aimZ: c.z + d.z * 9,
    };
    for (const p of [new Vector3(2, 1, -5), new Vector3(-3, 4, 2)]) {
      const at = inPicture(pose, p, 0.5);
      const real = p.clone().project(race.camera);
      expect(at.x).toBeCloseTo(real.x, 5);
      expect(at.y).toBeCloseTo(real.y, 5);
    }
  });
});

describe("buzzing", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });
  const load = async (stored: string | null, vibrate?: () => boolean) => {
    vi.resetModules();
    const data = new Map(stored === null ? [] : [["critterDash.buzz", stored]]);
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => data.set(k, v),
    });
    vi.stubGlobal("navigator", vibrate ? { vibrate } : {});
    return { ...(await import("../../src/ui/haptics")), data };
  };

  it("is on until switched off, and the choice is kept", async () => {
    const vibrate = vi.fn(() => true);
    const h = await load(null, vibrate);
    expect(h.isBuzzOn()).toBe(true);
    h.buzz("dash");
    h.buzz("bump");
    h.buzz("golden");
    expect(vibrate).toHaveBeenCalledTimes(3);
    h.setBuzz(false);
    h.buzz("dash");
    expect(vibrate).toHaveBeenCalledTimes(3);
    expect(h.data.get("critterDash.buzz")).toBe("0");
    expect((await load("0", vibrate)).isBuzzOn()).toBe(false);
  });

  it("does nothing on a device that cannot, or will not", async () => {
    (await load(null)).buzz("go");
    const h = await load(null, () => {
      throw new Error("not allowed");
    });
    expect(() => h.buzz("finish")).not.toThrow();
  });
});
