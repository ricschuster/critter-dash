import { describe, expect, it } from "vitest";
import {
  barAt,
  isOver,
  MAX_MS,
  minTime,
  workDone,
} from "../../src/app/loading";

const nothing = { code: false, facesDrawn: 0, faces: null, screen: false };

describe("load screen progress", () => {
  it("grows with each step to the whole", () => {
    expect(workDone(nothing)).toBe(0);
    const code = workDone({ ...nothing, code: true, faces: 4 });
    const half = workDone({
      ...nothing,
      code: true,
      faces: 4,
      facesDrawn: 2,
    });
    expect(code).toBeGreaterThan(0);
    expect(half).toBeGreaterThan(code);
    expect(
      workDone({ code: true, facesDrawn: 4, faces: 4, screen: true }),
    ).toBe(1);
    expect(
      workDone({ code: true, facesDrawn: 0, faces: 0, screen: true }),
    ).toBe(1);
  });

  it("takes at least 1.5 s, divided by the speed", () => {
    expect(minTime(1)).toBe(1500);
    expect(minTime(20)).toBe(75);
    expect(isOver(1, 1499, 1500)).toBe(false);
    expect(isOver(1, 1500, 1500)).toBe(true);
    expect(isOver(0.9, 3000, 1500)).toBe(false);
  });

  it("opens the game after 8 s whatever is missing", () => {
    expect(isOver(0, MAX_MS - 1, 1500)).toBe(false);
    expect(isOver(0, MAX_MS, 1500)).toBe(true);
    expect(barAt(0, 0, MAX_MS, 1500)).toBe(1);
  });

  it("runs ahead of neither the work nor the time, and never back", () => {
    expect(barAt(0, 1, 750, 1500)).toBe(0.5);
    expect(barAt(0, 0.3, 1500, 1500)).toBe(0.3);
    expect(barAt(0.6, 0.3, 1600, 1500)).toBe(0.6);
  });
});
