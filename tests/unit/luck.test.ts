import { describe, expect, it } from "vitest";
import { headToHead } from "../../src/core/harness";
import { SIM_CONFIG } from "../../src/core/simulation";
import { TRACKS } from "../../src/core/tracks";

// Luck targets (docs/design/02_core_design.md, Race simulation): a racer with
// 5% less power wins about 30% of head-to-heads, with 15% less about 5%.
const RACES = 2000;

function avgWin(cut: number): number {
  let sum = 0;
  for (const t of TRACKS) sum += headToHead(SIM_CONFIG, t, cut, RACES, 1);
  return sum / TRACKS.length;
}

describe("luck targets", () => {
  it("5% less power wins about 30% of head-to-heads", () => {
    expect(Math.abs(avgWin(0.05) - 0.3)).toBeLessThanOrEqual(0.04);
  });

  it("15% less power wins about 5% of head-to-heads", () => {
    expect(Math.abs(avgWin(0.15) - 0.05)).toBeLessThanOrEqual(0.03);
  });
});
