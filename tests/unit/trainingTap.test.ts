import { afterEach, describe, expect, it, vi } from "vitest";
import { createRng } from "../../src/core/rng";
import {
  CRITTER_LIMIT,
  createRun,
  FIXED_DT,
  type RunState,
  stepRun,
  type TapSteering,
  tapTo,
} from "../../src/core/training";
import { starsFor } from "../../src/core/training/stars";
import { createSteering } from "../../src/view/training/input";

const SKILLS = ["run", "swim", "climb", "fly"] as const;
const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);

/** Plays a run with taps: `next` says how long to wait and where to tap. */
function tapRun(
  run: RunState,
  next: (state: RunState) => { wait: number; delay: number; x: number | null },
): RunState {
  const taps: { at: number; x: number }[] = [];
  let going: TapSteering | null = null;
  let look = 0.5;
  while (!run.finished) {
    if (run.time >= look) {
      const { wait, delay, x } = next(run);
      look = run.time + wait;
      if (x !== null) taps.push({ at: run.time + delay, x });
    }
    while (taps[0] && taps[0].at <= run.time)
      going = tapTo(run, (taps.shift() as { x: number }).x);
    const steer = going?.(FIXED_DT) ?? null;
    if (steer === null) going = null;
    stepRun(run, steer ?? 0, FIXED_DT);
  }
  return run;
}

const edge = (x: number) =>
  Math.min(CRITTER_LIMIT, Math.max(-CRITTER_LIMIT, x));

describe("training by tapping", () => {
  it("two stars in most runs for a small child who taps at the acorns", () => {
    for (const skill of SKILLS) {
      const good = SEEDS.filter((seed) => {
        const rng = createRng(seed);
        const run = tapRun(createRun(seed, skill), (s) => {
          const from = s.distance + s.speed;
          // In flight the rings are as plain to see as the acorns.
          const at = [
            s.course.pickups.find(
              (p) => !s.collected[p.id] && p.distance > from,
            ),
            s.course.rings.find((r) => r.distance > from),
          ]
            .filter((p) => p !== undefined)
            .sort((a, b) => a.distance - b.distance)[0];
          // A metre off, and now and then somewhere else.
          const off = (rng.next() * 2 - 1) * (rng.next() < 0.15 ? 4 : 1);
          return {
            wait: 0.6 + rng.next() * 0.5,
            delay: 0.6,
            x: at ? edge(at.x + off) : null,
          };
        });
        return starsFor(run.points) >= 2;
      });
      expect(good.length, skill).toBeGreaterThan(SEEDS.length * 0.6);
    }
  });

  it("no three stars for tapping wildly", () => {
    for (const skill of SKILLS)
      for (const seed of SEEDS) {
        const rng = createRng(seed);
        const run = tapRun(createRun(seed, skill), (s) => ({
          wait: 0.1 + rng.next() * 0.4,
          delay: 0,
          x: edge(s.x / 2 + (rng.next() * 2 - 1) * 3),
        }));
        expect(starsFor(run.points), `${skill} ${seed}`).toBeLessThan(3);
      }
  });

  it("counts as steering only as far as it moves the critter", () => {
    const run = createRun(1, "run");
    stepRun(run, 50, FIXED_DT);
    stepRun(run, 50, FIXED_DT);
    expect(run.steered).toBeCloseTo(CRITTER_LIMIT);
  });
});

/** Enough of an element for the steering: listeners and a size. */
function fakeStage() {
  const on = new Map<string, (e: unknown) => void>();
  const target = {
    clientWidth: 400,
    clientHeight: 800,
    addEventListener: (type: string, f: (e: unknown) => void) =>
      on.set(type, f),
    removeEventListener: () => {},
    setPointerCapture: () => {},
  };
  vi.stubGlobal("window", {
    addEventListener: () => {},
    removeEventListener: () => {},
  });
  let goal = 0;
  const steering = createSteering(
    target as unknown as HTMLElement,
    {
      placeAt: (x) => (x - 200) / 50,
      tapTo: (place) => (dt) => {
        const gap = place - goal;
        if (Math.abs(gap) < 0.01) return null;
        return Math.sign(gap) * Math.min(Math.abs(gap), 10 * dt);
      },
      goal: () => goal,
    },
    () => {},
  );
  return {
    touch(type: string, pointerId: number, clientX: number) {
      on.get(`pointer${type}`)?.({
        type: `pointer${type}`,
        pointerId,
        pointerType: "touch",
        clientX,
        clientY: 600,
      });
    },
    /** Lets time pass; where the critter is on its way to after that. */
    after(seconds: number) {
      for (let t = 0; t < seconds; t += 0.02) goal += steering.take(0.02);
      return goal;
    },
  };
}

describe("steering by touch", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("a tap goes to its place, a hold to the place under the finger", () => {
    const s = fakeStage();
    s.touch("down", 1, 300);
    s.after(0.1);
    s.touch("up", 1, 300);
    expect(s.after(1)).toBeCloseTo(2, 1);
    s.touch("down", 2, 100);
    expect(s.after(1)).toBeCloseTo(-2, 1);
    s.touch("up", 2, 100);
    expect(s.after(1)).toBeCloseTo(-2, 1);
  });

  it("a drag moves by what the finger moves and no more", () => {
    const s = fakeStage();
    s.touch("down", 1, 300);
    // 40 of 400 pixels is a quarter of the way across 8 m.
    s.touch("move", 1, 320);
    s.touch("move", 1, 340);
    expect(s.after(1)).toBeCloseTo(2, 5);
    s.touch("up", 1, 340);
    expect(s.after(1)).toBeCloseTo(2, 5);
  });

  it("a finger that has dragged rests as well as any", () => {
    const s = fakeStage();
    s.touch("down", 1, 200);
    s.touch("move", 1, 240);
    s.touch("down", 2, 300);
    s.touch("move", 1, 243);
    s.touch("move", 2, 260);
    expect(s.after(1)).toBeCloseTo(0, 5);
  });

  it("a resting, trembling thumb never blocks another finger", () => {
    const s = fakeStage();
    s.touch("down", 1, 60);
    s.after(1);
    s.touch("down", 2, 200);
    s.touch("move", 1, 63);
    s.touch("move", 2, 240);
    s.touch("move", 1, 60);
    const there = s.after(1);
    expect(there).toBeCloseTo(-2.8 + 2, 1);
    // Lifting it does not hand over to the thumb, but a move of that does.
    s.touch("up", 2, 240);
    expect(s.after(1)).toBeCloseTo(there, 5);
    s.touch("move", 1, 100);
    expect(s.after(1)).toBeCloseTo(there + 2, 1);
  });
});
