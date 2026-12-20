import { describe, expect, it } from "vitest";
import { sectionType } from "../../src/core/sections";
import {
  TRACKS,
  trackLength,
  trackRefSeconds,
  validateTrack,
} from "../../src/core/tracks";
import type { Track } from "../../src/core/types";

const byId = (id: string): Track => {
  const t = TRACKS.find((x) => x.id === id);
  if (!t) throw new Error(id);
  return t;
};
const terrains = (t: Track) =>
  new Set(t.sections.map((s) => sectionType(s.kind).terrain));

describe("test tracks", () => {
  it("has four tracks with kebab-case ids and cup ceiling 20", () => {
    expect(TRACKS.map((t) => t.id)).toEqual([
      "meadow-mix",
      "splash-run",
      "high-steps",
      "sprint-field",
    ]);
    for (const t of TRACKS) {
      expect(t.id).toMatch(/^[a-z]+(-[a-z]+)*$/);
      expect(t.cupCeiling).toBe(20);
    }
  });
  for (const t of TRACKS) {
    it(`${t.name} validates and is 28 to 32 ref seconds`, () => {
      expect(validateTrack(t)).toEqual([]);
      expect(trackRefSeconds(t)).toBeGreaterThanOrEqual(28);
      expect(trackRefSeconds(t)).toBeLessThanOrEqual(32);
    });
  }
  it("Meadow Mix touches all four terrains", () => {
    expect(terrains(byId("meadow-mix"))).toEqual(
      new Set(["run", "swim", "climb", "fly"]),
    );
  });
  it("Splash Run is run and swim only", () => {
    expect(terrains(byId("splash-run"))).toEqual(new Set(["run", "swim"]));
  });
  it("High Steps has no swim", () => {
    expect(terrains(byId("high-steps")).has("swim")).toBe(false);
  });
  it("Sprint Field is run only", () => {
    expect(terrains(byId("sprint-field"))).toEqual(new Set(["run"]));
  });
  it("Splash Run's first swim is 27 m", () => {
    const pool = byId("splash-run").sections.find((s) => s.kind === "swim");
    expect(pool && sectionType(pool.kind).baseSpeed * pool.refSeconds).toBe(27);
  });
  it("trackLength sums section lengths", () => {
    // Sprint Field: (8 + 6 + 6 + 10) x 9
    expect(trackLength(byId("sprint-field"))).toBe(30 * 9);
  });
});

describe("validateTrack", () => {
  const good = byId("meadow-mix");
  it("flags too few sections", () => {
    expect(
      validateTrack({ ...good, sections: good.sections.slice(0, 3) }).length,
    ).toBeGreaterThan(0);
  });
  it("flags too many sections", () => {
    const sections = Array.from({ length: 9 }, () => ({
      kind: "run" as const,
      refSeconds: 3.5,
    }));
    expect(validateTrack({ ...good, sections })).toEqual(
      expect.arrayContaining([expect.stringContaining("4 to 8")]),
    );
  });
  it("flags a bad total", () => {
    const sections = good.sections.map((s) => ({ ...s, refSeconds: 1 }));
    expect(validateTrack({ ...good, sections })).toEqual(
      expect.arrayContaining([expect.stringContaining("28 to 32")]),
    );
  });
  it("flags non-positive seconds, unknown kinds and ceiling", () => {
    const sections = [
      { kind: "run" as const, refSeconds: 0 },
      { kind: "lava" as never, refSeconds: 10 },
      ...good.sections.slice(2),
    ];
    const errors = validateTrack({ ...good, cupCeiling: 0, sections });
    expect(errors.some((e) => e.includes("refSeconds"))).toBe(true);
    expect(errors.some((e) => e.includes("unknown kind"))).toBe(true);
    expect(errors.some((e) => e.includes("cupCeiling"))).toBe(true);
  });
});
