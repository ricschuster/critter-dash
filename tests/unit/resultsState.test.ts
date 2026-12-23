import { describe, expect, it } from "vitest";
import type { Why } from "../../src/core/why";
import {
  barFraction,
  barScale,
  podiumOrder,
  secondsLabel,
} from "../../src/view/resultsState";

const why = (deltas: number[], saved: number | null): Why => ({
  against: 0,
  finishGap: 0,
  rows: deltas.map((delta) => ({ terrain: "run", delta, trainThis: false })),
  gadget: saved === null ? null : { saved },
  cheer: null,
});

describe("resultsState", () => {
  it("scales by the largest absolute value including the gadget", () => {
    expect(barScale(why([1, -2], 0.5))).toBe(2);
    expect(barScale(why([1, -2], 3))).toBe(3);
    expect(barScale(why([1, -2], null))).toBe(2);
    expect(barScale(why([], null))).toBe(0);
  });
  it("gives bar fractions between 0 and 1", () => {
    expect(barFraction(-1, 2)).toBe(0.5);
    expect(barFraction(5, 2)).toBe(1);
    expect(barFraction(1, 0)).toBe(0);
  });
  it("orders the podium 2nd, 1st, 3rd", () => {
    const racers = [3, 1, 2, 4].map((place) => ({ place }));
    expect(podiumOrder(racers).map((r) => r.place)).toEqual([2, 1, 3]);
  });
  it("formats seconds with a sign", () => {
    expect(secondsLabel(1.234)).toBe("+1.23 s");
    expect(secondsLabel(-0.8)).toBe("-0.80 s");
    expect(secondsLabel(0)).toBe("0.00 s");
  });
});
