/** Training that grows by cup, special runs and catching up (note 10, R2). */
import { describe, expect, it } from "vitest";
import { trainingOptions } from "../../src/app/options";
import { TERRAINS } from "../../src/core/critters";
import { CUPS, RACES_PER_CUP } from "../../src/core/cups";
import { activeOwned, type Profile } from "../../src/core/profile";
import {
  addFriend,
  applyTraining,
  catchesUp,
  selectCritter,
} from "../../src/core/rewards";
import { createProfile } from "../../src/core/save";
import {
  buildCourse,
  chaseGap,
  chasePath,
  createRun,
  dropped,
  FIXED_DT,
  GROWTH,
  SPECIAL_RUNS,
  type SpecialRun,
  STAR_MARKS,
  starsFor,
  stepRun,
  TWIST_KINDS,
} from "../../src/core/training";
import { GOLD_PIECES, LATER_TWISTS } from "../../src/core/training/laterPieces";
import {
  LATER_PIECES,
  mirrorPiece,
  type Piece,
  validatePiece,
} from "../../src/core/training/pieces";
import { planRun, specialAt } from "../../src/core/training/plan";
import { createPlayer, type PlayerKind } from "../../src/core/training/players";
import type { Terrain } from "../../src/core/types";

const LEVELS = GROWTH.map((_, i) => i);
const KINDS = [null, ...SPECIAL_RUNS] as const;
const fresh = (id = "mia") => createProfile("Mia", "fox", id);
const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

function withRuns(p: Profile, runs: number): Profile {
  const tally = { ...p.album.tally, runs };
  return { ...p, album: { ...p.album, tally } };
}

describe("later pieces", () => {
  const all: Piece[] = [
    ...LATER_PIECES,
    ...TERRAINS.flatMap((t) => [...LATER_TWISTS[t], ...GOLD_PIECES[t]]),
  ];

  it("are valid, also mirrored, and wait for a later cup", () => {
    expect(new Set(all.map((p) => p.id)).size).toBe(all.length);
    for (const p of all) {
      expect(validatePiece(p), p.id).toEqual([]);
      expect(validatePiece(mirrorPiece(p)), p.id).toEqual([]);
      expect(mirrorPiece(mirrorPiece(p))).toEqual(p);
      expect(p.from, p.id).toBeGreaterThanOrEqual(1);
      expect(p.from, p.id).toBeLessThan(CUPS.length);
    }
  });

  it("are at least four new ones for each terrain, with a second twist", () => {
    for (const t of TERRAINS) {
      expect(LATER_TWISTS[t].length).toBeGreaterThanOrEqual(4);
      const { borrowed } = TWIST_KINDS[t];
      expect(LATER_TWISTS[t].some((p) => p[borrowed].length > 0)).toBe(true);
    }
  });
});

describe("courses that grow", () => {
  const cupOf = new Map(
    [
      ...LATER_PIECES,
      ...TERRAINS.flatMap((t) => [...LATER_TWISTS[t], ...GOLD_PIECES[t]]),
    ].map((p) => [p.id, p.from ?? 0]),
  );

  it("are worth 100 points in every cup and special run", () => {
    for (const level of LEVELS)
      for (const special of KINDS)
        for (const terrain of TERRAINS)
          for (const seed of seeds(20)) {
            const c = buildCourse(seed, terrain, { level, special });
            let points = 0;
            for (const p of c.pickups)
              points += p.kind === "golden" ? 5 : p.kind === "acorn" ? 1 : 0;
            for (const r of c.rings) points += r.place + 1;
            expect(points, `${terrain} ${level} ${special} ${seed}`).toBe(100);
            const seconds = c.length / c.speed;
            expect(seconds).toBeGreaterThan(25);
            expect(seconds).toBeLessThanOrEqual(33);
          }
  });

  it("get faster by cup, at most 30 percent, from the speed of today", () => {
    expect(GROWTH[0]?.speed).toBe(1);
    for (const [i, g] of GROWTH.entries()) {
      expect(g.speed).toBeGreaterThanOrEqual(GROWTH[i - 1]?.speed ?? 1);
      expect(g.speed).toBeLessThanOrEqual(1.3);
    }
  });

  it("never show a piece before its cup", () => {
    for (const level of LEVELS)
      for (const terrain of TERRAINS)
        for (const seed of seeds(20))
          for (const p of buildCourse(seed, terrain, { level }).pieces)
            expect(cupOf.get(p.id) ?? 0, p.id).toBeLessThanOrEqual(level);
  });

  it("are full of golden acorns in a Golden Rush", () => {
    const golden = (special: SpecialRun | null) =>
      buildCourse(3, "run", { special }).pickups.filter(
        (p) => p.kind === "golden",
      ).length;
    expect(golden("rush")).toBeGreaterThan(golden(null) + 3);
  });
});

describe("simulated players in every cup", () => {
  const stars = (
    kind: PlayerKind,
    terrain: Terrain,
    level: number,
    special: SpecialRun | null,
  ) => {
    const COUNT = 40;
    let sum = 0;
    for (const seed of seeds(COUNT)) {
      const state = createRun(seed, terrain, { level, special });
      const player = createPlayer(kind, seed);
      while (!state.finished) stepRun(state, player(state), FIXED_DT);
      sum += starsFor(state.points);
    }
    return sum / COUNT;
  };

  it("keep their stars", () => {
    for (const level of LEVELS)
      for (const terrain of TERRAINS)
        for (const special of level % 3 === 1 ? KINDS : [null]) {
          const name = `${terrain} ${level} ${special}`;
          const decent = stars("decent", terrain, level, special);
          expect(decent, name).toBeGreaterThanOrEqual(1.95);
          // Few seeds: the aim of 1.2 is checked by `npm run training`.
          const loose = stars("loose", terrain, level, special);
          expect(loose, name).toBeGreaterThanOrEqual(1.05);
        }
  }, 60_000);
});

describe("the next run", () => {
  it("is a special one once in five, never twice in a row", () => {
    for (const id of ["a", "b", "c", "d", "e", "f"]) {
      const p = fresh(id);
      const list = Array.from({ length: 150 }, (_, n) => specialAt(p, n));
      expect(list.slice(0, 3)).toEqual([null, null, null]);
      expect(list.filter(Boolean)).toHaveLength(30);
      for (const kind of SPECIAL_RUNS)
        expect(list.filter((s) => s === kind)).toHaveLength(10);
      list.forEach((s, i) => {
        if (s) expect(list[i + 1] ?? null).toBeNull();
      });
      const kinds = list.filter(Boolean);
      kinds.forEach((s, i) => {
        expect(s).not.toBe(kinds[i + 1]);
      });
    }
  });

  it("can not be drawn again by leaving or by changing critter", () => {
    let p = addFriend(withRuns(fresh(), 23), "beaver");
    const plan = planRun(p);
    expect(planRun(p)).toEqual(plan);
    p = selectCritter(p, "beaver");
    expect(planRun(p)).toMatchObject({
      special: plan.special,
      world: plan.world,
    });
  });

  it("starts in the meadow as today", () => {
    expect(planRun(fresh())).toEqual({
      level: 0,
      world: "meadow",
      special: null,
      friend: null,
    });
  });

  it("shows the world of the open cup, now and then an earlier one", () => {
    const steps = [5, 5, 5, 2, 0, 0];
    const cup3 = { ...fresh(), cup: 3, steps };
    const worlds = Array.from(
      { length: 200 },
      (_, n) => planRun(withRuns(cup3, n)).world,
    );
    const now = worlds.filter((w) => w === CUPS[3]?.theme).length;
    expect(now).toBeGreaterThanOrEqual(140);
    expect(now).toBeLessThan(200);
    expect(new Set(worlds).size).toBe(4);
    const just = { ...cup3, steps: [5, 5, 5, 0, 0, 0] };
    for (let n = 0; n < 20; n++)
      expect(planRun(withRuns(just, n)).world).toBe(CUPS[3]?.theme);
  });

  it("shows every world after the ending, and no night run at night", () => {
    const steps = CUPS.map(() => RACES_PER_CUP);
    const done = { ...fresh(), cup: CUPS.length - 1, steps };
    const plans = Array.from({ length: 300 }, (_, n) =>
      planRun(withRuns(done, n)),
    );
    expect(new Set(plans.map((p) => p.world)).size).toBe(CUPS.length);
    for (const p of plans)
      if (p.special === "night") expect(p.world).not.toBe("night");
  });
});

describe("chase", () => {
  it("comes nearer with every acorn and is never caught", () => {
    expect(chaseGap(40)).toBeLessThan(chaseGap(0));
    expect(chaseGap(100)).toBe(chaseGap(STAR_MARKS[2]));
    expect(chaseGap(100)).toBeGreaterThan(8);
  });

  it("runs round or over everything in the way", () => {
    for (const terrain of TERRAINS)
      for (const seed of seeds(40)) {
        const course = buildCourse(seed, terrain, {
          level: 5,
          special: "chase",
        });
        const way = chasePath(course);
        for (const o of course.obstacles) {
          const at = way(o.distance);
          const clear = at.h > 0 || Math.abs(at.x - o.x) >= o.width / 2;
          expect(clear, `${terrain} ${seed}`).toBe(true);
        }
      }
  });

  it("drops an acorn as the friend goes by", () => {
    const run = createRun(1, "run", { special: "chase" });
    const acorn = { x: 0, distance: 30 };
    expect(dropped(run, acorn, 29)).toBe(false);
    expect(dropped(run, acorn, 30)).toBe(true);
    expect(dropped(createRun(1, "run"), acorn, 0)).toBe(true);
  });
});

describe("rewards", () => {
  const two = () => {
    let p = applyTraining(fresh(), "run", 3, null).profile;
    p = applyTraining(p, "run", 3, null).profile;
    p = applyTraining(p, "run", 3, null).profile;
    p = {
      ...p,
      critters: [
        ...p.critters,
        { ...activeOwned(p), speciesId: "beaver", stats: { ...LOW } },
      ],
    };
    return p;
  };
  const LOW = { run: 5, swim: 5, climb: 5, fly: 5 };

  it("double the gain of a friend that is behind, until it is level", () => {
    const p = selectCritter(two(), "beaver");
    expect(catchesUp(p, "run")).toBe(true);
    const first = applyTraining(p, "run", 1, null);
    expect(first).toMatchObject({ doubled: true, gained: 4, coins: 0 });
    let now = first.profile;
    for (let i = 0; i < 20; i++)
      now = applyTraining(now, "run", 3, null).profile;
    expect(catchesUp(now, "run")).toBe(false);
  });

  it("do not double for the best one, or for an only critter", () => {
    expect(catchesUp(two(), "run")).toBe(false);
    expect(applyTraining(fresh(), "run", 1, null)).toMatchObject({
      doubled: false,
      gained: 2,
    });
  });

  it("add a few coins for a special run, and the same points", () => {
    const plain = applyTraining(fresh(), "swim", 2, null);
    const special = applyTraining(fresh(), "swim", 2, "chase");
    expect(special.gained).toBe(plain.gained);
    expect(plain.coins).toBe(0);
    expect(special).toMatchObject({ coins: 10, bonus: 10 });
    expect(special.profile.coins).toBe(plain.profile.coins + 10);
  });
});

describe("the review URL", () => {
  const read = (q: string) => trainingOptions(new URLSearchParams(q));

  it("sets world, level and special run", () => {
    expect(read("train=run&world=snow&special=chase")).toMatchObject({
      world: "snow",
      level: CUPS.findIndex((c) => c.theme === "snow"),
      special: "chase",
    });
    expect(read("train=fly&world=beach&level=6")).toMatchObject({
      world: "beach",
      level: 5,
    });
  });

  it("leaves the rest to the profile", () => {
    expect(read("train=run&world=moon&special=x&level=9")).toMatchObject({
      world: null,
      level: null,
      special: null,
    });
  });
});
