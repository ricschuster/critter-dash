import { describe, expect, it } from "vitest";
import { gadgetWeight, headToHead, leaningSwing } from "../../src/core/harness";
import { SIM_CONFIG } from "../../src/core/simulation";
import { TRACKS } from "../../src/core/tracks";

const track = (id: string) => {
  const t = TRACKS.find((x) => x.id === id);
  if (!t) throw new Error(id);
  return t;
};

describe("tuning harness mechanics", () => {
  it("is reproducible with the same seed", () => {
    const t = track("meadow-mix");
    expect(headToHead(SIM_CONFIG, t, 0.05, 200, 7)).toBe(
      headToHead(SIM_CONFIG, t, 0.05, 200, 7),
    );
    expect(gadgetWeight(SIM_CONFIG, t, 50, 7)).toEqual(
      gadgetWeight(SIM_CONFIG, t, 50, 7),
    );
  });

  it("gives the weaker racer a win rate in (0, 0.5)", () => {
    const w = headToHead(SIM_CONFIG, track("meadow-mix"), 0.05, 200, 3);
    expect(w).toBeGreaterThan(0);
    expect(w).toBeLessThan(0.5);
  });

  it("floaties save nothing on Sprint Field and time on Splash Run", () => {
    expect(
      gadgetWeight(SIM_CONFIG, track("sprint-field"), 200, 1).floatiesSaved,
    ).toBe(0);
    expect(
      gadgetWeight(SIM_CONFIG, track("splash-run"), 200, 1).floatiesSaved,
    ).toBeGreaterThan(0);
  });

  it("leaning swing is 1.08 / 0.92 and leaves the species list clean", async () => {
    const { SPECIES } = await import("../../src/core/critters");
    const before = SPECIES.length;
    const s = leaningSwing(SIM_CONFIG, "run");
    expect(s.timeRatio).toBeCloseTo(1.08 / 0.92, 9);
    expect(s.equivalentPowerCut).toBeGreaterThan(0.1);
    expect(s.equivalentPowerCut).toBeLessThan(0.5);
    expect(SPECIES.length).toBe(before);
  });
});
