import { describe, expect, it } from "vitest";
import {
  SECTION_TYPES,
  sectionLength,
  sectionType,
} from "../../src/core/sections";
import type { SectionKind } from "../../src/core/types";

const EXPECTED: Record<SectionKind, [string, number]> = {
  flat: ["run", 9],
  hill: ["run", 6],
  mud: ["run", 5],
  pool: ["swim", 4],
  river: ["swim", 5],
  wall: ["climb", 2.5],
  tree: ["climb", 3],
  cliff: ["climb", 2],
  gap: ["fly", 10],
  updraft: ["fly", 6],
  slide: ["fly", 12],
};

describe("section types", () => {
  it("has all 11 kinds", () => {
    expect(SECTION_TYPES).toHaveLength(11);
    expect(new Set(SECTION_TYPES.map((t) => t.kind)).size).toBe(11);
  });
  for (const [kind, [terrain, speed]] of Object.entries(EXPECTED)) {
    it(`${kind} is ${terrain} at ${speed} m/s`, () => {
      const t = sectionType(kind as SectionKind);
      expect(t.terrain).toBe(terrain);
      expect(t.baseSpeed).toBe(speed);
    });
  }
  it("sectionLength is refSeconds x baseSpeed", () => {
    expect(sectionLength({ kind: "pool", refSeconds: 6 })).toBe(24);
    expect(sectionLength({ kind: "wall", refSeconds: 4 })).toBe(10);
  });
  it("throws on an unknown kind", () => {
    expect(() => sectionType("lava" as SectionKind)).toThrow();
  });
});
