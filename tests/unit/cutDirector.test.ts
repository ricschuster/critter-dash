import { describe, expect, it } from "vitest";
import type { RaceResult, RacerResult, Segment } from "../../src/core/types";
import { FAR_BEHIND, planCuts } from "../../src/view/cutDirector";
import { gadgetUseTimes } from "../../src/view/raceSounds";

function seg(start: number, end: number, gadgetActive: boolean): Segment {
  return {
    startTime: start,
    endTime: end,
    startDist: 0,
    endDist: 0,
    speed: 5,
    sectionIndex: 0,
    gadgetActive,
  };
}
function racer(
  lane: number,
  finishTime: number,
  segments: Segment[] = [],
): RacerResult {
  return {
    lane,
    critterId: "x",
    segments,
    sectionTimes: [],
    finishTime,
    gadgetSaved: 0,
    gadgetUsesFired: 0,
    place: 1,
  };
}
const race = (racers: RacerResult[]) => ({ racers }) as unknown as RaceResult;

describe("planCuts", () => {
  it("gives a 2 s gadget close-up on the first use only, then the finish shot", () => {
    const me = racer(0, 40, [
      seg(0, 10, false),
      seg(10, 14, true),
      seg(14, 20, false),
      seg(20, 24, true),
    ]);
    const cuts = planCuts(race([me, racer(1, 39)]), 0);
    expect(cuts).toEqual([
      { kind: "gadget", start: 10, end: 12 },
      { kind: "finish", start: 36, end: 41.5 },
    ]);
  });
  it("has no gadget cut when the gadget never fires", () => {
    const cuts = planCuts(race([racer(0, 30, [seg(0, 30, false)])]), 0);
    expect(cuts).toEqual([{ kind: "finish", start: 27, end: 31.5 }]);
  });
  it("ends the finish shot at the leader when far behind", () => {
    const cuts = planCuts(
      race([racer(0, 20 + FAR_BEHIND + 1), racer(1, 20)]),
      0,
    );
    expect(cuts).toEqual([{ kind: "finish", start: 17, end: 20 }]);
  });
  it("keeps the finish shot to your finish when only slightly behind", () => {
    const cuts = planCuts(race([racer(0, 20 + FAR_BEHIND), racer(1, 20)]), 0);
    expect(cuts[0]?.end).toBe(20 + FAR_BEHIND + 1.5);
  });
  it("drops a gadget cut closer than 4 s to the finish shot", () => {
    // finish shot starts at 27; gadget ends at 24 (gap 3)
    const me = racer(0, 30, [seg(0, 22, false), seg(22, 25, true)]);
    expect(planCuts(race([me]), 0).map((c) => c.kind)).toEqual(["finish"]);
  });
  it("keeps a gadget cut that is exactly 4 s clear", () => {
    const me = racer(0, 30, [seg(0, 21, false), seg(21, 25, true)]);
    expect(planCuts(race([me]), 0).map((c) => c.kind)).toEqual([
      "gadget",
      "finish",
    ]);
  });
  it("drops a gadget cut that starts inside the finish shot", () => {
    const me = racer(0, 30, [seg(0, 28, false), seg(28, 29, true)]);
    expect(planCuts(race([me]), 0).map((c) => c.kind)).toEqual(["finish"]);
  });
});

describe("gadgetUseTimes", () => {
  it("counts contiguous gadget segments as one use", () => {
    const me = racer(0, 30, [
      seg(0, 5, false),
      seg(5, 7, true),
      seg(7, 9, true),
      seg(9, 12, false),
      seg(12, 14, true),
    ]);
    expect(gadgetUseTimes(race([me]), 0)).toEqual([5, 12]);
  });
});
