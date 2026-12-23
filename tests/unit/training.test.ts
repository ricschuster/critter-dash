import { describe, expect, it } from "vitest";
import { TERRAINS } from "../../src/core/critters";
import {
  buildCourse,
  createRun,
  FIXED_DT,
  type RunEvent,
  type RunState,
  STAR_MARKS,
  starsFor,
  steerRun,
  stepRun,
} from "../../src/core/training";
import type { Pickup } from "../../src/core/training/course";
import {
  mirrorPiece,
  PIECES,
  type Piece,
  validatePiece,
} from "../../src/core/training/pieces";
import { createPlayer, type PlayerKind } from "../../src/core/training/players";
import { STEER_FOR_STARS } from "../../src/core/training/stars";
import { TWIST_PIECES } from "../../src/core/training/twistPieces";
import {
  type Current,
  currentX,
  LEAP_LENGTH,
} from "../../src/core/training/twists";
import type { Terrain } from "../../src/core/types";

const courses = (n: number) =>
  TERRAINS.flatMap((terrain) => seeds(n).map((s) => [s, terrain] as const));

const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

/** A run on an empty course with only the given things on it. */
function bare(
  pickups: Omit<Pickup, "id">[] = [],
  obstacles: RunState["course"]["obstacles"] = [],
): RunState {
  const state = createRun(1, "run");
  state.course.pads = [];
  state.course.pickups = pickups.map((p, id) => ({ ...p, id }));
  state.course.obstacles = obstacles;
  state.collected = pickups.map(() => false);
  return state;
}

function run(state: RunState, seconds: number, steer = 0): RunEvent[] {
  const events: RunEvent[] = [];
  for (let i = 0; i < Math.round(seconds / FIXED_DT); i++) {
    events.push(...stepRun(state, steer, FIXED_DT));
  }
  return events;
}

describe("pieces", () => {
  it("are 12 valid pieces, 3 without obstacles, also mirrored", () => {
    expect(PIECES).toHaveLength(12);
    expect(new Set(PIECES.map((p) => p.id)).size).toBe(12);
    expect(PIECES.filter((p) => p.obstacles.length === 0)).toHaveLength(3);
    for (const p of PIECES) {
      expect(validatePiece(p), p.id).toEqual([]);
      expect(validatePiece(mirrorPiece(p)), p.id).toEqual([]);
      expect(mirrorPiece(mirrorPiece(p))).toEqual(p);
    }
  });

  it("have four valid ones with a twist for each terrain", () => {
    const twist = {
      run: "pads",
      swim: "currents",
      climb: "cones",
      fly: "rings",
    };
    for (const terrain of TERRAINS) {
      expect(TWIST_PIECES[terrain]).toHaveLength(4);
      for (const p of TWIST_PIECES[terrain]) {
        expect(validatePiece(p), p.id).toEqual([]);
        expect(validatePiece(mirrorPiece(p)), p.id).toEqual([]);
        expect(mirrorPiece(mirrorPiece(p))).toEqual(p);
        for (const kind of ["pads", "currents", "cones", "rings"] as const) {
          expect(p[kind].length > 0, p.id).toBe(kind === twist[terrain]);
        }
      }
    }
  });

  it("are rejected when a rule is broken", () => {
    const good = PIECES[0] as Piece;
    const bad: Piece[] = [
      { ...good, acorns: good.acorns.slice(1) },
      {
        ...good,
        obstacles: [{ kind: "bush", x: -1.6, distance: 2, width: 1.5 }],
      },
      {
        ...good,
        obstacles: [{ kind: "log", x: 0, distance: 15, width: 3 }],
      },
      { ...good, special: { x: -1.6, distance: 15 } },
      { ...good, special: { x: 4.5, distance: 15 } },
      // A twist where it does harm.
      { ...good, pads: [{ x: 0, distance: 20 }] },
      { ...good, cones: [{ x: -1.6, distance: 16 }] },
      {
        ...good,
        currents: [{ x: 0, distance: 5, length: 10, shift: 2 }],
        obstacles: [{ kind: "bush", x: 2, distance: 17, width: 1.5 }],
      },
    ];
    for (const p of bad) expect(validatePiece(p)).not.toEqual([]);
  });
});

describe("course", () => {
  it("follows the layout rules", () => {
    for (const [seed, terrain] of courses(200)) {
      const course = buildCourse(seed, terrain);
      expect(course.length).toBe(300);
      expect(new Set(course.pieces.map((p) => p.id)).size).toBe(9);
      const first = PIECES.find((p) => p.id === course.pieces[0]?.id);
      expect(first?.obstacles).toHaveLength(0);
      let points = 0;
      const where: Record<string, number[]> = { golden: [], magnet: [] };
      for (const p of course.pickups) {
        points += p.kind === "golden" ? 5 : p.kind === "acorn" ? 1 : 0;
        where[p.kind]?.push(Math.floor((p.distance - 20) / 30) + 1);
      }
      // Together, as one check a pickup takes seconds.
      const spots = course.pickups.map((p) => p.distance);
      expect(Math.min(...spots)).toBeGreaterThan(20);
      expect(Math.max(...spots)).toBeLessThan(290);
      // Rings are worth 1, 2, 3 and 4 in a row.
      for (const r of course.rings) points += r.place + 1;
      expect(points).toBe(100);
      const { pads, currents, cones, rings } = course;
      const twists = [pads, currents, cones, rings].map((t) => t.length);
      expect(twists.filter((n) => n > 0)).toHaveLength(1);
      expect(Math.max(...twists)).toBeGreaterThanOrEqual(3);
      for (const t of [...pads, ...currents, ...cones, ...rings]) {
        expect(t.distance).toBeGreaterThan(50);
      }
      expect(where.magnet).toHaveLength(1);
      expect([2, 3, 4]).toContain(where.magnet?.[0]);
      expect(where.golden).toHaveLength(2);
      expect([5, 6]).toContain(where.golden?.[0]);
      expect([8, 9]).toContain(where.golden?.[1]);
    }
  });

  it("starts the twist in its simplest form in a lesson", () => {
    for (const [seed, terrain] of courses(50)) {
      const ids = TWIST_PIECES[terrain].map((p) => p.id);
      const course = buildCourse(seed, terrain, { lesson: "own" });
      const met = course.pieces.filter((p) => ids.includes(p.id));
      expect(met).toHaveLength(3);
      expect(met[0]?.id).toBe(ids[0]);
    }
  });

  it("is the same for the same seed", () => {
    expect(buildCourse(7, "run")).toEqual(buildCourse(7, "run"));
    expect(buildCourse(7, "run")).not.toEqual(buildCourse(8, "run"));
  });
});

describe("run", () => {
  it("is deterministic however the time is cut up", () => {
    const whole = createRun(3, "swim");
    const parts = createRun(3, "swim");
    const a = stepRun(whole, 1, 40);
    const b: RunEvent[] = stepRun(parts, 1, 0);
    while (!parts.finished) b.push(...stepRun(parts, 0, 0.007));
    expect(b).toEqual(a);
    expect(parts.points).toBe(whole.points);
    expect(whole.distance).toBe(300);
  });

  it("takes 30 s without bumps and finishes once", () => {
    const state = bare();
    const events = run(state, 31);
    expect(state.time).toBeCloseTo(30, 1);
    expect(events).toEqual([
      { type: "starReached", star: 1 },
      { type: "finish", points: 0, stars: 1 },
    ]);
    expect(stepRun(state, 1, 1)).toEqual([]);
  });

  it("caps sideways speed and stops softly at the edge", () => {
    const state = bare();
    stepRun(state, 100, 0.1);
    expect(state.x).toBeCloseTo(1.2);
    run(state, 0.15);
    const nearEdge = state.x;
    stepRun(state, 0, FIXED_DT);
    expect(state.x - nearEdge).toBeLessThan(12 * FIXED_DT);
    run(state, 2);
    expect(state.x).toBeCloseTo(3.6, 1);
    expect(state.x).toBeLessThanOrEqual(3.6);
  });

  it("steers without moving forward during the countdown", () => {
    const state = bare();
    steerRun(state, 2, 1);
    expect(state.x).toBeCloseTo(2);
    expect(state.distance).toBe(0);
  });

  it("bumps softly: slow, half steering, then immune", () => {
    const state = bare(
      [],
      [
        { kind: "bush", x: 0, distance: 10, width: 1.5 },
        { kind: "bush", x: 0, distance: 14, width: 1.5 },
      ],
    );
    const events = run(state, 1);
    expect(events).toMatchObject([{ type: "bump", kind: "bush" }]);
    expect(state.speed).toBe(5);
    stepRun(state, 1, FIXED_DT);
    expect(state.targetX).toBe(0.5);
    stepRun(state, -1, FIXED_DT);
    expect(run(state, 1)).toEqual([]);
    expect(state.speed).toBe(10);
  });

  it("counts an unbroken line and resets it on a miss", () => {
    const at = (distance: number, x = 0) =>
      ({ kind: "acorn", x, distance }) as const;
    const events = run(bare([at(5), at(8), at(11, 3), at(14)]), 2);
    expect(events.map((e) => e.type === "acorn" && e.streak)).toEqual([
      1, 2, 1,
    ]);
  });

  it("pulls acorns and golden acorns in with the magnet for 5 s", () => {
    const state = bare([
      { kind: "magnet", x: 0, distance: 5 },
      { kind: "acorn", x: 3, distance: 15 },
      { kind: "golden", x: -3, distance: 25 },
      { kind: "acorn", x: 3, distance: 80 },
    ]);
    const events = run(state, 1.4);
    expect(state.pulled.length + state.points).toBeGreaterThan(0);
    events.push(...run(state, 8));
    expect(events.map((e) => e.type)).toEqual([
      "magnetStart",
      "acorn",
      "golden",
      "magnetEnd",
    ]);
    expect(state.points).toBe(6);
    expect(state.magnetLeft).toBe(0);
  });

  it("reports each star as the bar passes its mark", () => {
    const state = bare(
      Array.from({ length: 92 }, (_, i) => ({
        kind: "acorn" as const,
        x: 0,
        distance: 5 + i,
      })),
    );
    // Someone who steers.
    state.steered = STEER_FOR_STARS;
    const stars = run(state, 31).flatMap((e) =>
      e.type === "starReached" ? [e.star] : [],
    );
    expect(stars).toEqual([1, 2, 3]);
  });
});

describe("hop pads", () => {
  const over = (x: number) => {
    const state = bare(
      [
        { kind: "acorn", x, distance: 17, h: 2.6 },
        { kind: "acorn", x, distance: 30 },
      ],
      [{ kind: "log", x, distance: 17, width: 3 }],
    );
    state.course.pads = [{ x: 0, distance: 10 }];
    return run(state, 3).map((e) => e.type);
  };

  it("throw the critter over logs and through the acorns in the air", () => {
    expect(over(0)).toEqual(["leap", "acorn", "land", "acorn"]);
  });

  it("do nothing when missed, and high acorns stay out of reach", () => {
    const state = bare([{ kind: "acorn", x: 0, distance: 17, h: 2.6 }]);
    state.course.pads = [{ x: 3, distance: 10 }];
    expect(run(state, 2)).toEqual([]);
  });

  it("last as long as the leap", () => {
    const state = bare();
    state.course.pads = [{ x: 0, distance: 10 }];
    run(state, 1.1);
    expect(state.leapFrom).toBe(10);
    run(state, LEAP_LENGTH / 10);
    expect(state.leapFrom).toBeNull();
  });
});

describe("currents", () => {
  const flow: Current = { x: 0, distance: 10, length: 14, shift: -3 };
  const swim = (steer: number, seconds: number) => {
    const state = bare();
    state.course.currents = [flow];
    run(state, 1);
    return { state, events: run(state, seconds, steer) };
  };

  it("carry the critter forward and sideways", () => {
    const { state, events } = swim(0, 0.6);
    expect(events).toEqual([{ type: "current", id: 0 }]);
    expect(state.speed).toBeCloseTo(14);
    expect(state.x).toBeCloseTo(currentX(flow, state.distance), 1);
    run(state, 1.5);
    expect(state.x).toBeCloseTo(-3, 1);
    expect(state.speed).toBeCloseTo(10);
  });

  it("never win over the steering", () => {
    const { state } = swim(0.1, 0.6);
    expect(state.x).toBeGreaterThan(1.4);
    expect(state.current).toBe(-1);
  });
});

describe("rolling pinecones", () => {
  const climb = (x: number) => {
    const state = bare();
    state.course.cones = [{ x: 0, distance: 40 }];
    state.cones = [{ phase: "waiting", distance: 47.5, time: 0, past: false }];
    steerRun(state, x, 1);
    const met: Record<string, number> = {};
    let where = 0;
    while (state.time < 6) {
      for (const e of stepRun(state, 0, FIXED_DT)) {
        met[e.type] = state.time;
        if (e.type === "bump" || e.type === "conePast") where = state.distance;
      }
    }
    return { state, met, where };
  };

  it("warn a second ahead and bump softly", () => {
    const { state, met, where } = climb(0);
    expect((met.coneRolls ?? 0) - (met.coneWarning ?? 0)).toBeCloseTo(1, 1);
    expect(met.bump).toBeGreaterThan(met.coneRolls ?? 99);
    expect(where).toBeGreaterThan(38);
    expect(state.points).toBe(0);
    expect(state.cones[0]?.phase).toBe("gone");
  });

  it("go by beside the lane, at the place marked", () => {
    const { met, where } = climb(2);
    expect(met.bump).toBeUndefined();
    expect(where).toBeCloseTo(40, 0);
  });
});

describe("rings", () => {
  const fly = (xs: number[]) => {
    const state = bare();
    state.course.rings = xs.map((x, i) => ({
      x,
      distance: 10 + i * 5,
      place: i % 4,
    }));
    return run(state, 6).flatMap((e) =>
      e.type === "ring" ? [e.full ? "full" : e.worth] : [],
    );
  };

  it("are worth more in a row; a miss or a new row starts again", () => {
    expect(fly([0, 0, 0, 0, 0, 0])).toEqual([1, 2, 3, "full", 1, 2]);
    expect(fly([0, 0, 3, 0])).toEqual([1, 2, 1]);
  });
});

describe("an unbroken line", () => {
  it("is called out at 10, 20 and 30 acorns, for no points", () => {
    const state = bare(
      Array.from({ length: 45 }, (_, i) => ({
        kind: "acorn" as const,
        x: 0,
        distance: 5 + i,
      })),
    );
    const lines = run(state, 6).flatMap((e) =>
      e.type === "line" ? [e.count] : [],
    );
    expect(lines).toEqual([10, 20, 30]);
    expect(state.points).toBe(45);
  });
});

describe("stars", () => {
  it("come from the points, at least one", () => {
    expect(STAR_MARKS).toEqual([45, 68, 92]);
    expect([0, 45, 67, 68, 91, 92, 100].map(starsFor)).toEqual([
      1, 1, 1, 2, 2, 3, 3,
    ]);
  });
});

describe("simulated players", () => {
  const COUNT = 200;
  const play = (kind: PlayerKind, terrain: Terrain) =>
    seeds(COUNT).map((seed) => {
      const state = createRun(seed, terrain);
      const player = createPlayer(kind, seed);
      while (!state.finished) stepRun(state, player(state), FIXED_DT);
      return state.points;
    });
  const share = (points: number[], test: (p: number) => boolean) =>
    points.filter(test).length / points.length;
  const mean = (list: number[]) =>
    list.reduce((sum, v) => sum + v, 0) / list.length;

  it("meet the targets of the design note, alike in all four", () => {
    const means: Record<string, number[]> = {};
    for (const terrain of TERRAINS) {
      const points = {
        idle: play("idle", terrain),
        loose: play("loose", terrain),
        decent: play("decent", terrain),
        best: play("best", terrain),
      };
      for (const [name, p] of Object.entries(points)) {
        means[name] = [...(means[name] ?? []), mean(p)];
        if (process.env.TRAINING_TABLE) {
          const stars = [1, 2, 3].map((n) =>
            share(p, (v) => starsFor(v) === n).toFixed(2),
          );
          process.stdout.write(
            `${terrain} ${name}: mean ${mean(p).toFixed(1)} min ${Math.min(...p)} max ${Math.max(...p)}, mean stars ${mean(p.map(starsFor)).toFixed(2)}, shares ${stars}, ${STAR_MARKS[0]}+ ${share(p, (v) => v >= STAR_MARKS[0]).toFixed(2)}\n`,
          );
        }
      }
      const { idle, loose, decent, best } = points;
      expect(share(idle, (p) => p < STAR_MARKS[0])).toBeGreaterThan(0.8);
      expect(share(loose, (p) => p >= STAR_MARKS[0])).toBeGreaterThanOrEqual(
        0.95,
      );
      expect(share(decent, (p) => p >= STAR_MARKS[1])).toBeGreaterThan(0.8);
      expect(Math.min(...best)).toBeGreaterThanOrEqual(90);
    }
    for (const kind of ["loose", "decent", "best"]) {
      const m = means[kind] as number[];
      expect(Math.max(...m) - Math.min(...m), kind).toBeLessThan(8);
    }
  }, 30_000);
});
