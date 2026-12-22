import { describe, expect, it } from "vitest";
import { TERRAINS } from "../../src/core/critters";
import { CUPS } from "../../src/core/cups";
import {
  familyRate,
  relayRate,
  trailRate,
  wildRate,
} from "../../src/core/harness";
import { RELAY_STEPS } from "../../src/core/modes";

// Smaller samples than `npm run tune`, so the bounds have some points of slack.
const within = (x: number, low: number, high: number) => {
  expect(x).toBeGreaterThanOrEqual(low);
  expect(x).toBeLessThanOrEqual(high);
};

describe("mode balance", () => {
  it.each(CUPS.map((c, i) => [c.name, i] as const))("wild in %s", (_, i) => {
    within(wildRate(i, 0, 0.6, 100, 1).medal, 0.7, 0.95);
    within(wildRate(i, 6, 0.6, 100, 1).medal, 0.3, 0.65);
  });

  it.each(CUPS.map((c, i) => [c.name, i] as const))(
    "wild in %s does not favour a specialist or a maxed critter",
    (_, i) => {
      within(wildRate(i, 0, "specialist", 100, 1).medal, 0.64, 0.95);
      within(wildRate(i, 6, "specialist", 100, 1).medal, 0.3, 0.68);
      within(wildRate(i, 6, 1, 100, 1).medal, 0.3, 0.77);
    },
  );

  it.each(TERRAINS)("%s trail", (terrain) => {
    for (let step = 0; step < CUPS.length; step++) {
      const { gold, medal } = trailRate(terrain, step, 200, 1);
      within(gold, 0.27, 0.63);
      within(medal, 0.74, 1);
    }
  });

  it("relays", () => {
    for (let step = 0; step < RELAY_STEPS; step++) {
      const { gold, medal } = relayRate(step, 300, 1);
      within(gold, 0.24, 0.56);
      within(medal, 0.69, 1);
    }
  });

  it("a fair family race gives the newer player a real chance", () => {
    within(familyRate(5, true, 30, 1).newerFirst, 0.3, 0.6);
    expect(familyRate(5, false, 30, 1).newerFirst).toBeLessThan(0.1);
  });
});
