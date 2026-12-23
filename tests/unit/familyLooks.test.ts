import { describe, expect, it } from "vitest";
import { familyFurs } from "../../src/app/raceRun";
import { colourHex, NATURAL } from "../../src/core/cosmetics";
import { STARTER_SPECIES } from "../../src/core/critters";
import { ALIKE, colourGap, familyFur } from "../../src/core/familyLooks";
import { createProfile } from "../../src/core/save";
import { FAMILY_COLOURS } from "../../src/view/family";

const pairs = <T>(all: readonly T[]) =>
  all.flatMap((a, i) => all.slice(i + 1).map((b) => [a, b] as const));

describe("family looks", () => {
  it("have six label colours that anybody can tell apart", () => {
    for (const [a, b] of pairs(FAMILY_COLOURS))
      expect(colourGap(a, b), `${a} ${b}`).toBeGreaterThan(28);
  });

  it("are clearly different for six of the same starter", () => {
    for (const speciesId of STARTER_SPECIES) {
      const fur = familyFur(
        FAMILY_COLOURS.map((player) => ({
          speciesId,
          colourId: NATURAL,
          player,
        })),
      );
      // The first one stays as it is.
      expect(fur[0]).toBe(colourHex(speciesId, NATURAL));
      for (const [a, b] of pairs(fur))
        expect(colourGap(a, b), `${speciesId} ${a} ${b}`).toBeGreaterThan(
          ALIKE,
        );
    }
  });

  it("leave a colour that was picked, and those without a double", () => {
    const [orange = "", blue = "", green = ""] = FAMILY_COLOURS;
    const look = (speciesId: string, colourId: string, player: string) => ({
      speciesId,
      colourId,
      player,
    });
    const fur = familyFur([
      look("fox", NATURAL, orange),
      look("fox", "golden", blue),
      look("beaver", NATURAL, green),
    ]);
    expect(fur[1]).toBe(colourHex("fox", "golden"));
    expect(fur[2]).toBe(colourHex("beaver", NATURAL));
    // Two who picked the same: one is another shade of it.
    const [first, second] = familyFur([
      look("fox", "sky", orange),
      look("fox", "sky", blue),
    ]) as [string, string];
    expect(first).toBe(colourHex("fox", "sky"));
    expect(colourGap(first, second)).toBeGreaterThan(ALIKE);
  });

  it("only count who is in the race", () => {
    const profiles = ["a", "b", "c"].map((id) => createProfile(id, "fox", id));
    const furs = familyFurs(
      {
        mode: "family",
        seed: 1,
        fair: true,
        players: ["b", "c"].map((profileId) => ({ profileId, gadgetId: null })),
      },
      profiles,
    );
    expect(Object.keys(furs)).toEqual(["b", "c"]);
    expect(furs.b).toBe(colourHex("fox", NATURAL));
    expect(furs.c).not.toBe(furs.b);
  });
});
