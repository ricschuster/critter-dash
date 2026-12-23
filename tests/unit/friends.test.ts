import { describe, expect, it } from "vitest";
import {
  morePlaces,
  shopPlace,
  shopTab,
  wardrobe,
  wearCount,
  wearShelf,
  wonFrom,
} from "../../src/app/collect";
import { friendWords } from "../../src/app/friendWords";
import {
  COLOURS,
  HATS,
  WEARABLES,
  wearablesFrom,
} from "../../src/core/cosmetics";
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
    expect(shopTab(p)).toBe("wear");
    const dressed = { ...p, cosmetics: wearablesFrom("shop").map((w) => w.id) };
    expect(shopTab(dressed)).toBe("colours");
  });

  it("is one with something the coins reach", () => {
    const cheapest = Math.min(...COLOURS.slice(1).map((c) => c.price));
    const p = {
      ...fresh(),
      cup: 5,
      gadgets: allGadgets,
      cosmetics: wearablesFrom("shop").map((w) => w.id),
      habitatOwned: HABITAT_ITEMS.map((i) => i.id),
      coins: cheapest,
    };
    expect(shopTab(p)).toBe("colours");
  });
});

describe("the Wear tab", () => {
  const ids = (list: readonly { id: string }[]) => list.map((w) => w.id);
  const with_ = (...cosmetics: string[]): Profile => ({
    ...fresh(),
    cosmetics,
  });

  it("opens at a place with something the coins reach, else to save for", () => {
    const hats = ids(HATS);
    expect(shopPlace({ ...with_(), coins: 60 })).toBe("hat");
    expect(shopPlace({ ...with_("party-hat"), coins: 80 })).toBe("hat");
    expect(shopPlace({ ...with_(...hats), coins: 80 })).toBe("neck");
    expect(shopPlace({ ...with_(...hats), coins: 0 })).toBe("neck");
    const all = ids(wearablesFrom("shop"));
    expect(shopPlace({ ...with_(...all), coins: 900 })).toBe("hat");
  });

  it("shows what is not for sale only once it is theirs, and first", () => {
    expect(ids(wearShelf(with_(), "hat"))).toEqual(ids(HATS));
    const p = with_("phoenix-crown", "party-hat", "star-necklace");
    expect(ids(wearShelf(p, "hat"))).toEqual(["phoenix-crown", ...ids(HATS)]);
    expect(ids(wardrobe(p, "hat"))).toEqual(["party-hat", "phoenix-crown"]);
    expect(wardrobe(p, "back")).toEqual([]);
  });

  it("counts all there is for a place", () => {
    const p = with_("phoenix-crown", "party-hat", "star-necklace");
    expect(wearCount(p, "hat")).toEqual({ have: 2, of: 29 });
    expect(wearCount(p, "neck")).toEqual({ have: 1, of: 12 });
    expect(wearCount(p, "face").have).toBe(0);
  });

  it("knows where won things are from, and what is left to win", () => {
    expect(wonFrom("party-hat")).toBeNull();
    expect(wonFrom("winners-wreath")).toBe("album");
    expect(wonFrom("pearl")).toBe("album");
    expect(wonFrom("teddy-backpack")).toBe("cute");
    expect(wonFrom("bat-cape")).toBe("lantern");
    expect(wonFrom("sand-castle")).toBe("summer");
    expect(wonFrom("duck-pond")).toBeNull();
    expect(morePlaces(with_(), "hat")).toEqual([
      "album",
      "cute",
      "legendary",
      "festival",
    ]);
    expect(morePlaces(with_("daisy-glasses"), "face")).toEqual(["festival"]);
    expect(morePlaces(with_(...ids(WEARABLES)), "back")).toEqual([]);
  });
});
