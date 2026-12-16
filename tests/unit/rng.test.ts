import { describe, expect, it } from "vitest";
import { createRng } from "../../src/core/rng";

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
