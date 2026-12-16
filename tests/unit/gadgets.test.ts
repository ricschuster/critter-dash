import { describe, expect, it } from "vitest";
import { PUFF_FLOATIES, validateGadget } from "../../src/core/gadgets";

describe("Puff Floaties", () => {
  it("has the design note numbers", () => {
    expect(PUFF_FLOATIES).toEqual({
      id: "puff-floaties",
      name: "Puff Floaties",
      tier: "sprout",
      terrains: ["swim"],
      boost: 0.2,
      uses: 3,
      distancePerUse: 20,
      chargeDistance: 0,
    });
  });
  it("validates", () => {
    expect(validateGadget(PUFF_FLOATIES)).toEqual([]);
  });
  it("flags invalid values", () => {
    expect(validateGadget({ ...PUFF_FLOATIES, terrains: [] })).not.toEqual([]);
    expect(validateGadget({ ...PUFF_FLOATIES, boost: 0 })).not.toEqual([]);
    expect(validateGadget({ ...PUFF_FLOATIES, uses: 0 })).not.toEqual([]);
    expect(validateGadget({ ...PUFF_FLOATIES, distancePerUse: 0 })).not.toEqual(
      [],
    );
    expect(
      validateGadget({ ...PUFF_FLOATIES, chargeDistance: -1 }),
    ).not.toEqual([]);
    expect(
      validateGadget({ ...PUFF_FLOATIES, tier: "x" as never }),
    ).not.toEqual([]);
  });
});
