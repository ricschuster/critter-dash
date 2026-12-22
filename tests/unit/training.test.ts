import { describe, expect, it } from "vitest";
import {
  buildCourse,
  COURSE_LENGTH,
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

const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

/** A run on an empty course with only the given things on it. */
function bare(
  pickups: Omit<Pickup, "id">[] = [],
  obstacles: RunState["course"]["obstacles"] = [],
): RunState {
  const state = createRun(1);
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
    ];
    for (const p of bad) expect(validatePiece(p)).not.toEqual([]);
  });
});

describe("course", () => {
  it("follows the layout rules", () => {
    for (const seed of seeds(200)) {
      const course = buildCourse(seed);
      expect(course.length).toBe(300);
      expect(new Set(course.pieces.map((p) => p.id)).size).toBe(9);
      const first = PIECES.find((p) => p.id === course.pieces[0]?.id);
      expect(first?.obstacles).toHaveLength(0);
      let points = 0;
      const where: Record<string, number[]> = { golden: [], magnet: [] };
      for (const p of course.pickups) {
        points += p.kind === "golden" ? 5 : p.kind === "acorn" ? 1 : 0;
        where[p.kind]?.push(Math.floor((p.distance - 20) / 30) + 1);
        expect(p.distance).toBeGreaterThan(20);
        expect(p.distance).toBeLessThan(290);
      }
      expect(points).toBe(100);
      expect(where.magnet).toHaveLength(1);
      expect([2, 3, 4]).toContain(where.magnet?.[0]);
      expect(where.golden).toHaveLength(2);
      expect([5, 6]).toContain(where.golden?.[0]);
      expect([8, 9]).toContain(where.golden?.[1]);
    }
  });

  it("is the same for the same seed", () => {
    expect(buildCourse(7)).toEqual(buildCourse(7));
    expect(buildCourse(7)).not.toEqual(buildCourse(8));
  });
});

describe("run", () => {
  it("is deterministic however the time is cut up", () => {
    const whole = createRun(3);
    const parts = createRun(3);
    const a = stepRun(whole, 1, 40);
    const b: RunEvent[] = stepRun(parts, 1, 0);
    while (!parts.finished) b.push(...stepRun(parts, 0, 0.007));
    expect(b).toEqual(a);
    expect(parts.points).toBe(whole.points);
    expect(whole.distance).toBe(COURSE_LENGTH);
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
      Array.from({ length: 80 }, (_, i) => ({
        kind: "acorn" as const,
        x: 0,
        distance: 5 + i,
      })),
    );
    const stars = run(state, 31).flatMap((e) =>
      e.type === "starReached" ? [e.star] : [],
    );
    expect(stars).toEqual([1, 2, 3]);
  });
});

describe("stars", () => {
  it("come from the points, at least one", () => {
    expect(STAR_MARKS).toEqual([25, 55, 80]);
    expect([0, 25, 54, 55, 79, 80, 100].map(starsFor)).toEqual([
      1, 1, 1, 2, 2, 3, 3,
    ]);
  });
});

describe("simulated players", () => {
  const COUNT = 300;
  const play = (kind: PlayerKind) =>
    seeds(COUNT).map((seed) => {
      const state = createRun(seed);
      const player = createPlayer(kind, seed);
      while (!state.finished) stepRun(state, player(state), FIXED_DT);
      return state.points;
    });
  const share = (points: number[], test: (p: number) => boolean) =>
    points.filter(test).length / points.length;

  it("meet the targets of the design note", () => {
    const idle = play("idle");
    const loose = play("loose");
    const decent = play("decent");
    const best = play("best");
    if (process.env.TRAINING_TABLE) {
      for (const [name, p] of Object.entries({ idle, loose, decent, best })) {
        const sorted = [...p].sort((a, b) => a - b);
        const stars = [1, 2, 3].map((n) =>
          share(p, (v) => starsFor(v) === n).toFixed(2),
        );
        process.stdout.write(
          `${name} min ${sorted[0]} median ${sorted[COUNT / 2]} max ${sorted[COUNT - 1]} stars ${stars} 25+ ${share(p, (v) => v >= 25).toFixed(2)}\n`,
        );
      }
    }
    expect(share(idle, (p) => p < 25)).toBeGreaterThan(0.8);
    expect(share(loose, (p) => p >= 25)).toBeGreaterThanOrEqual(0.95);
    expect(share(decent, (p) => p >= 55)).toBeGreaterThan(0.8);
    expect(Math.min(...best)).toBeGreaterThanOrEqual(90);
  });
});
