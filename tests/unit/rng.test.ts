import { describe, expect, it } from "vitest";
import { createRng, hashSeed } from "../../src/core/rng";

const take = (seed: number, n: number) => {
  const r = createRng(seed);
  return Array.from({ length: n }, () => r.next());
};

describe("createRng", () => {
  it("gives the same sequence for the same seed", () => {
    expect(take(42, 20)).toEqual(take(42, 20));
  });
  it("stays within [0, 1)", () => {
    for (const v of take(7, 5000)) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
  it("differs between seeds", () => {
    expect(take(1, 10)).not.toEqual(take(2, 10));
  });
});

describe("hashSeed", () => {
  it("is deterministic and a 32-bit unsigned integer", () => {
    const h = hashSeed(1, 2, "wobble");
    expect(hashSeed(1, 2, "wobble")).toBe(h);
    expect(Number.isInteger(h)).toBe(true);
    expect(h).toBeGreaterThanOrEqual(0);
    expect(h).toBeLessThan(2 ** 32);
  });
  it("differs by seed, lane and stream", () => {
    const h = hashSeed(1, 2, "wobble");
    expect(hashSeed(2, 2, "wobble")).not.toBe(h);
    expect(hashSeed(1, 3, "wobble")).not.toBe(h);
    expect(hashSeed(1, 2, "quirk")).not.toBe(h);
  });
});
