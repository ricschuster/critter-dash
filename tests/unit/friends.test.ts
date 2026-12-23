import { describe, expect, it } from "vitest";
import { shopTab } from "../../src/app/collect";
import { friendWords } from "../../src/app/friendWords";
import { COLOURS, HATS } from "../../src/core/cosmetics";
import { SPECIES } from "../../src/core/critters";
import { friendGoal, friendGoals, nextFriend } from "../../src/core/friends";
import { GADGETS } from "../../src/core/gadgets";
import { HABITAT_ITEMS } from "../../src/core/habitat";
import { newCritter, type Profile } from "../../src/core/profile";
import { createProfile } from "../../src/core/save";

const fresh = (): Profile => createProfile("Mia", "fox", "mia");

describe("friend goals", () => {
  it("lists every species once, and a way to each missing one", () => {
    const goals = friendGoals(fresh());
    expect(goals.map((g) => g.speciesId)).toEqual(SPECIES.map((s) => s.id));
    for (const g of goals.filter((x) => !x.owned)) {
      expect(g.source, g.speciesId).not.toBe("start");
      expect(g.need, g.speciesId).toBeGreaterThan(0);
      expect(g.have).toBeLessThanOrEqual(g.need);
      const words = friendWords(g);
      expect(words.short.length, words.short).toBeLessThanOrEqual(14);
      expect(words.long.length, words.long).toBeLessThanOrEqual(44);
    }
  });

  it("counts the races of the cup that brings the friend", () => {
    const p = { ...fresh(), steps: [3, 0, 0, 0, 0, 0] };
    expect(friendGoal(p, "otter")).toMatchObject({
      source: "cup",
      cup: 0,
      have: 3,
      need: 5,
      open: true,
      owned: false,
    });
    expect(friendGoal(p, "hare").open).toBe(false);
  });

  it("is full once the friend is here, however it came", () => {
    const p = fresh();
    const goal = friendGoal(
      { ...p, critters: [...p.critters, newCritter("otter", 10)] },
      "otter",
    );
    expect(goal.owned).toBe(true);
    expect(goal.have).toBe(goal.need);
  });

  it("points at the closest one that can be worked on", () => {
    const p = { ...fresh(), steps: [4, 0, 0, 0, 0, 0] };
    expect(nextFriend(friendGoals(p))?.speciesId).toBe("otter");
    const all = {
      ...p,
      critters: SPECIES.map((s) => newCritter(s.id, 10)),
    };
    expect(nextFriend(friendGoals(all))).toBeNull();
  });
});

describe("the tab the shop opens on", () => {
  const allGadgets = Object.fromEntries(GADGETS.map((g) => [g.id, 1]));

  it("is the gadgets while one can be paid", () => {
    expect(shopTab({ ...fresh(), coins: 5000 })).toBe("gadgets");
  });

  it("is never a sold out one", () => {
    const p = { ...fresh(), cup: 5, gadgets: allGadgets, coins: 0 };
    expect(shopTab(p)).toBe("hats");
    const dressed = { ...p, cosmetics: HATS.map((h) => h.id) };
    expect(shopTab(dressed)).toBe("colours");
  });

  it("is one with something the coins reach", () => {
    const cheapest = Math.min(...COLOURS.slice(1).map((c) => c.price));
    const p = {
      ...fresh(),
      cup: 5,
      gadgets: allGadgets,
      cosmetics: HATS.map((h) => h.id),
      habitatOwned: HABITAT_ITEMS.map((i) => i.id),
      coins: cheapest,
    };
    expect(shopTab(p)).toBe("colours");
  });
});
