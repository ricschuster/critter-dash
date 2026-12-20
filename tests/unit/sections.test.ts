import { describe, expect, it } from "vitest";
import {
  SECTION_TYPES,
  sectionLength,
  sectionType,
} from "../../src/core/sections";
import type { SectionKind } from "../../src/core/types";

const EXPECTED: Record<SectionKind, [string, number]> = {
  run: ["run", 9],
  swim: ["swim", 4.5],
  climb: ["climb", 2.5],
  glide: ["fly", 12],
};

describe("section types", () => {
  it("has all 4 kinds", () => {
    expect(SECTION_TYPES).toHaveLength(4);
    expect(new Set(SECTION_TYPES.map((t) => t.kind)).size).toBe(4);
  });
  for (const [kind, [terrain, speed]] of Object.entries(EXPECTED)) {
    it(`${kind} is ${terrain} at ${speed} m/s`, () => {
      const t = sectionType(kind as SectionKind);
      expect(t.terrain).toBe(terrain);
      expect(t.baseSpeed).toBe(speed);
    });
  }
  it("sectionLength is refSeconds x baseSpeed", () => {
    expect(sectionLength({ kind: "swim", refSeconds: 6 })).toBe(27);
    expect(sectionLength({ kind: "climb", refSeconds: 4 })).toBe(10);
  });
  it("throws on an unknown kind", () => {
    expect(() => sectionType("lava" as SectionKind)).toThrow();
  });
});
