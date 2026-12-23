/** Tokens, presents and the friends that come with them (11, D and E). */
import { describe, expect, it } from "vitest";
import { awardAlbum, GOALS } from "../../src/core/album";
import { boxCount, wonKinds } from "../../src/core/boxKinds";
import { CUPS } from "../../src/core/cups";
import {
  earnTokens,
  type FestivalGain,
  festivalState,
  giftFor,
  markPresentsSeen,
  newPresents,
  nextPresent,
} from "../../src/core/festival";
import { friendGoal, friendGoals } from "../../src/core/friends";
import { FESTIVAL_ITEMS, HABITAT_ITEMS } from "../../src/core/habitat";
import {
  type FamilyRef,
  presentBox,
  settle,
  settleFamily,
} from "../../src/core/modes";
import { findOwned, newProfile, type Profile } from "../../src/core/profile";
import { applyTraining, clearBoxes } from "../../src/core/rewards";
import {
  createProfile,
  loadSave,
  SAVE_KEY,
  type SaveStorage,
} from "../../src/core/save";
import {
  dayFrom,
  FESTIVALS,
  type FestivalId,
  findFestival,
} from "../../src/core/season";
import { wear } from "../../src/core/shop";

const DAYS: Record<FestivalId, readonly [number, number]> = {
  winter: [12, 24],
  spring: [3, 28],
  summer: [7, 20],
  lantern: [10, 31],
};
const dayIn = (id: FestivalId, year = 2027) => dayFrom(year, ...DAYS[id]);
const QUIET = dayFrom(2027, 2, 10);
const fresh = (extra: Partial<Profile> = {}): Profile => ({
  ...newProfile("p", "Mia", "fox"),
  ...extra,
});
const load = (raw: unknown): Profile => {
  const text = JSON.stringify({ version: 1, profiles: [raw] });
  const storage: SaveStorage = {
    getItem: (k) => (k === SAVE_KEY ? text : null),
    setItem: () => {},
  };
  return loadSave(storage).profiles[0] as Profile;
};
const earn = (p: Profile, tokens: number, day: number) => {
  const { profile, gain } = earnTokens(p, tokens, day);
  return { profile, gain: gain as FestivalGain };
};

describe("tokens", () => {
  const cup = { mode: "cup", cup: 0, race: 0 } as const;

  it("come for the place in a race, and one for a run", () => {
    const day = dayIn("winter");
    const tokens = [1, 2, 3, 4, 6].map(
      (place) => settle(fresh(), cup, place, day).festival?.tokens,
    );
    expect(tokens).toEqual([3, 2, 2, 1, 1]);
    const run = applyTraining(fresh(), "run", 2, null, day);
    expect(run.festival).toMatchObject({ id: "winter", tokens: 1, total: 1 });
    expect(run.profile.festival).toEqual({
      id: "winter",
      year: 2027,
      tokens: 1,
      given: 0,
    });
  });

  it("come only for what counts, while a festival runs", () => {
    const p = fresh();
    const day = dayIn("winter");
    expect(settle(p, cup, 1).festival).toBeNull();
    expect(settle(p, cup, 1, QUIET)).toEqual(settle(p, cup, 1));
    expect(settle(p, { ...cup, race: 3 }, 1, day).profile).toBe(p);
    expect(applyTraining(p, "run", 7 as never, null, day).profile).toBe(p);
    expect(applyTraining(p, "run", 1, null, QUIET).festival).toBeNull();
    expect(earnTokens(p, 5, QUIET)).toEqual({ profile: p, gain: null });
  });

  it("come in every mode, and for each of a family", () => {
    const day = dayIn("winter");
    const p = fresh({
      cup: 5,
      steps: CUPS.map(() => 5),
      critters: [...fresh().critters, ...fresh().critters.slice(0, 1)],
    });
    for (const ref of [
      { mode: "wild", seed: 1 },
      { mode: "visit", day },
      { mode: "trail", terrain: "run", step: 0 },
      { mode: "relay", step: 0 },
      { mode: "star", cup: 0, race: 0 },
    ] as const)
      expect(settle(p, ref, 2, day).festival?.tokens, ref.mode).toBe(2);

    const all = ["a", "b", "c"].map((id) => ({ ...fresh(), id }));
    const ref: FamilyRef = {
      mode: "family",
      seed: 1,
      fair: true,
      players: ["a", "b"].map((profileId) => ({ profileId, gadgetId: null })),
    };
    const out = settleFamily(all, ref, { a: 1, b: 5 }, day);
    expect(out.profiles.map((x) => x.festival?.tokens)).toEqual([
      3,
      1,
      undefined,
    ]);
    expect(out.festival.a?.presents[0]?.gift).toEqual({
      kind: "wear",
      id: "santa-hat",
    });
    expect(out.festival.b?.presents).toEqual([]);
    expect(settleFamily(all, ref, { a: 1, b: 5 }).festival).toEqual({});
  });

  it("have their coins and boxes in those of the race", () => {
    const day = dayIn("winter");
    const near = (tokens: number, given: number) =>
      fresh({ festival: { id: "winter", year: 2027, tokens, given } });
    const plain = settle(fresh(), cup, 1);
    const coins = settle(near(7, 1), cup, 1, day);
    expect(coins.coins).toBe(plain.coins + 60);
    expect(coins.profile.coins).toBe(coins.coins);
    const box = settle(near(24, 3), cup, 1, day);
    expect(box).toMatchObject({ boxes: 2, special: { festival: 1 } });
    expect(boxCount(box.profile)).toBe(2);
  });
});

describe("the present track", () => {
  it.each(FESTIVALS.map((f) => f.id))("%s: every present is reached", (id) => {
    const f = findFestival(id);
    let p = fresh();
    const got: { at: number; kind: string }[] = [];
    for (let i = 0; i < 125; i++) {
      const left = nextPresent(festivalState(p, { id, year: 2027 })).left;
      const { profile, gain } = earn(p, 1, dayIn(id));
      expect(gain.presents).toHaveLength(left === 1 ? 1 : 0);
      for (const x of gain.presents) {
        expect(x.got).toBe("new");
        got.push({ at: gain.total, kind: x.gift.kind });
      }
      p = profile;
    }
    const third = f.friend ? "friend" : "box";
    expect(got).toEqual([
      { at: 3, kind: "wear" },
      { at: 8, kind: "coins" },
      { at: 15, kind: third },
      ...[25].map((at) => ({ at, kind: "box" })),
      { at: 35, kind: "item" },
      ...[50, 65, 85, 105, 125].map((at) => ({ at, kind: "box" })),
    ]);
    expect(p.cosmetics).toEqual([f.wearables[0]]);
    expect(p.habitatOwned).toEqual([f.item]);
    expect(p.coins).toBe(60);
    expect(p.specialBoxes).toEqual({
      cute: 1,
      legendary: f.friend ? 1 : 2,
      festival: 4,
    });
    expect(p.album.welcome).toEqual(f.friend ? [f.friend] : []);
    if (f.friend) expect(findOwned(p, f.friend)?.stats.run).toBe(11);
    expect(p.festival).toMatchObject({ tokens: 125, given: 10 });
    // The friend is not handed out, nor welcomed, a second time.
    expect(awardAlbum(p).album.welcome).toEqual(p.album.welcome);
  });

  it("hands out all at once when many tokens come together", () => {
    const { gain, profile } = earn(fresh({ cup: 2 }), 40, dayIn("lantern"));
    expect(gain.presents.map((x) => x.tokens)).toEqual([3, 8, 15, 25, 35]);
    expect(gain).toMatchObject({ coins: 90, boxes: 1, total: 40 });
    expect(profile.coins).toBe(90);
  });

  it("starts again the next year, with coins for doubles", () => {
    const first = earn(fresh(), 40, dayIn("winter", 2026)).profile;
    const later = dayFrom(2027, 1, 3);
    expect(earn(first, 1, later).profile.festival?.tokens).toBe(41);
    const { gain, profile } = earn(first, 40, dayIn("winter", 2027));
    expect(profile.festival).toMatchObject({ year: 2027, tokens: 40 });
    expect(gain.presents.map((x) => [x.got, x.coins])).toEqual([
      ["double", 100],
      ["new", 60],
      ["double", 100],
      ["new", 0],
      ["double", 100],
    ]);
    expect(profile.cosmetics).toEqual(first.cosmetics);
    expect(profile.critters).toHaveLength(first.critters.length);
  });

  it("starts anew for another festival, and keeps what was won", () => {
    const p = earn(fresh(), 40, dayIn("spring")).profile;
    const q = earn(p, 1, dayIn("summer")).profile;
    expect(q.festival).toMatchObject({ id: "summer", tokens: 1, given: 0 });
    expect(q.cosmetics).toEqual(["bunny-ears"]);
    expect(findOwned(q, "easter-bunny")).toBeDefined();
  });
});

describe("what the screens show", () => {
  it("counts the presents not looked at yet", () => {
    const p = earn(fresh(), 8, dayIn("winter")).profile;
    const seenBy = (q: Profile) =>
      newPresents(festivalState(q, { id: "winter", year: 2027 }));
    expect(seenBy(p)).toBe(2);
    const looked = markPresentsSeen(p);
    expect(seenBy(looked)).toBe(0);
    expect(markPresentsSeen(looked)).toBe(looked);
    expect(load(looked).festival?.seen).toBe(2);
    expect(seenBy(earn(looked, 7, dayIn("winter")).profile)).toBe(1);
    // Another festival has presents of its own.
    const next = earn(looked, 3, dayIn("lantern", 2028)).profile;
    expect(newPresents(next.festival as never)).toBe(1);
    expect(markPresentsSeen(fresh())).toMatchObject({ festival: null });
  });

  it("repairs a bad count of them", () => {
    const state = { id: "winter", year: 2027, tokens: 20, given: 3 };
    const back = (seen: unknown) =>
      load({ ...fresh(), festival: { ...state, seen } }).festival;
    expect(back(99)?.seen).toBe(3);
    for (const bad of [undefined, -1, "2", 1.5])
      expect(back(bad)).toEqual(state);
  });

  it("names the coins that a double pays, as they are paid", () => {
    const hat = { kind: "wear", id: "santa-hat" } as const;
    expect(giftFor(fresh(), hat)).toBe(hat);
    const owner = fresh({ cup: 2, cosmetics: ["santa-hat"] });
    const shown = giftFor(owner, hat);
    expect(shown).toEqual({ kind: "coins", coins: 150 });
    const [paid] = earn(owner, 3, dayIn("winter")).gain.presents;
    expect(paid).toMatchObject({ got: "double", coins: 150 });
    expect(giftFor(owner, { kind: "coins", coins: 60 })).toEqual({
      kind: "coins",
      coins: 90,
    });
  });

  it("knows the boxes of a race before it is run", () => {
    const p = fresh({ cup: 5, steps: CUPS.map(() => 5) });
    for (let race = 0; race < 5; race++) {
      const steps = [race, 0, 0, 0, 0, 0];
      const cup = settle(fresh({ steps }), { mode: "cup", cup: 0, race }, 1);
      expect(cup).toMatchObject(clearBoxes(race));
      const star = settle(
        { ...p, modes: { ...p.modes, stars: steps } },
        { mode: "star", cup: 0, race },
        1,
      );
      expect(star).toMatchObject(clearBoxes(race, true));
    }
    const kinds = new Set<string | null>();
    for (let day = 20_000; day < 20_060; day++) {
      const { boxes, special } = settle(p, { mode: "visit", day }, 1);
      const kind = presentBox(day);
      expect(wonKinds(boxes, special)).toEqual(kind ? [{ kind, n: 1 }] : []);
      kinds.add(kind);
    }
    expect(kinds.size).toBe(3);
  });

  it("splits won boxes by kind", () => {
    expect(wonKinds(4, { legendary: 1, festival: 2 })).toEqual([
      { kind: "surprise", n: 1 },
      { kind: "festival", n: 2 },
      { kind: "legendary", n: 1 },
    ]);
    expect(wonKinds(0)).toEqual([]);
  });
});

describe("the new friends", () => {
  const met = (n: number) => ({
    day: 1,
    met: ["biscuit", "captain", "rosie", "merlin", "pixel"].slice(0, n),
  });
  const base = fresh();
  const wears = ["crown", "red-scarf", "sunglasses", "red-cape", "santa-hat"];
  const ways: [string, Partial<Profile>, Partial<Profile>][] = [
    [
      "pig",
      { album: { ...base.album, tally: { ...base.album.tally, boxes: 9 } } },
      { album: { ...base.album, tally: { ...base.album.tally, boxes: 10 } } },
    ],
    [
      "monkey",
      { cosmetics: [...wears, "bow-tie", "beanie", "sunny", "minty"] },
      { cosmetics: [...wears, "bow-tie", "beanie", "bandana"] },
    ],
    ["penguin", { eventsWon: 0 }, { eventsWon: 1 }],
    ["lion", { eventsWon: 2 }, { eventsWon: 3 }],
    ["seal", { visitor: met(4) }, { visitor: met(5) }],
    [
      "octopus",
      { gadgets: Object.fromEntries([..."abcdefghijk"].map((k) => [k, 1])) },
      { gadgets: Object.fromEntries([..."abcdefghijkl"].map((k) => [k, 1])) },
    ],
    [
      "cougar",
      { modes: { ...base.modes, bestStreak: 5 } },
      { modes: { ...base.modes, bestStreak: 6 } },
    ],
  ];

  it.each(ways)("%s joins at its count", (id, before, after) => {
    expect(findOwned(awardAlbum(fresh(before)), id)).toBeUndefined();
    const goal = friendGoal(fresh(before), id);
    expect(goal.have).toBe(goal.need - 1);
    const p = awardAlbum(fresh(after));
    expect(findOwned(p, id)).toBeDefined();
    expect(p.album.welcome).toContain(id);
  });

  it("open with the mode they are won in", () => {
    const open = (p: Profile) =>
      friendGoals(p)
        .filter((g) => g.open)
        .map((g) => g.speciesId);
    for (const id of ["pig", "monkey", "octopus"])
      expect(open(base)).toContain(id);
    for (const id of ["penguin", "lion", "cougar", "seal"])
      expect(open(base)).not.toContain(id);
    const later = open(fresh({ cup: 1, steps: [5, 0, 0, 0, 0, 0] }));
    for (const id of ["penguin", "lion", "cougar", "seal"])
      expect(later).toContain(id);
  });

  it("say which festival, and whether it runs", () => {
    const p = earn(fresh(), 4, dayIn("winter")).profile;
    const goal = { source: "festival", festival: "winter", have: 4, need: 15 };
    expect(friendGoal(p, "reindeer", dayIn("winter"))).toMatchObject({
      ...goal,
      open: true,
    });
    expect(friendGoal(p, "reindeer", QUIET)).toMatchObject({
      ...goal,
      open: false,
    });
    expect(friendGoal(p, "reindeer").open).toBe(false);
    expect(friendGoal(p, "spider", dayIn("winter"))).toMatchObject({
      festival: "lantern",
      have: 0,
      open: false,
    });
  });
});

describe("the save", () => {
  it("round trips all that is new", () => {
    let p = earn(fresh(), 40, dayIn("winter")).profile;
    p = wear(p, "fox", "santa-hat");
    p = { ...p, cosmetics: [...p.cosmetics, "candy-scarf"], eventsWon: 2 };
    p = wear({ ...p, event: { week: 2970, done: 2 } }, "fox", "candy-scarf");
    p = { ...p, habitat: { ...p.habitat, tree: "christmas-tree" } };
    const back = load(p);
    expect(back).toEqual(p);
    // Long after the festival the friend is still here.
    const later = earn(back, 1, dayIn("summer", 2028)).profile;
    expect(findOwned(load(later), "reindeer")).toBeDefined();
  });

  it("loads one from before with all it had", () => {
    const p: Profile = {
      ...createProfile("Mia", "fox", "mia"),
      coins: 321,
      boxes: 4,
      cosmetics: ["crown", "sunny", "pearl", "pancake-hat"],
      habitatOwned: ["seesaw"],
      habitat: { ...fresh().habitat, play: "seesaw" },
      cup: 0,
      steps: [2, 0, 0, 0, 0, 0],
    };
    const dressed = wear(wear(p, "fox", "crown"), "fox", "sunny");
    const { specialBoxes, festival, event, eventsWon, ...old } = dressed;
    const back = load(old);
    expect(back).toMatchObject({
      coins: 321,
      boxes: 4,
      cosmetics: old.cosmetics,
      habitat: old.habitat,
      cup: 0,
      steps: old.steps,
      critters: old.critters,
      specialBoxes: { cute: 0, legendary: 0, festival: 0 },
      festival: null,
      event: { week: 0, done: 0 },
      eventsWon: 0,
    });
    expect(back.critters.every((c) => !("wear" in c))).toBe(true);
  });

  it("repairs bad parts", () => {
    const bad = (raw: object) => load({ ...fresh(), ...raw });
    expect(
      bad({ specialBoxes: { cute: -2, legendary: 3.7, moon: 4 } }).specialBoxes,
    ).toEqual({ cute: 0, legendary: 3, festival: 0 });
    for (const festival of [
      7,
      "winter",
      { id: "moon", year: 1 },
      { id: "winter" },
    ])
      expect(bad({ festival }).festival).toBeNull();
    const state = { id: "winter", year: 2027, tokens: 20 };
    // Never more than was reached, and nothing handed out twice.
    for (const given of [99, undefined, "x"])
      expect(bad({ festival: { ...state, given } }).festival?.given).toBe(3);
    expect(bad({ festival: { ...state, tokens: -4 } }).festival).toEqual({
      ...state,
      tokens: 0,
      given: 0,
    });
    expect(bad({ event: { week: "x", done: 9 }, eventsWon: -1 })).toMatchObject(
      { event: { week: 0, done: 3 }, eventsWon: 0 },
    );
    const critters = fresh().critters.map((c) => ({
      ...c,
      wear: { neck: "crown", face: "sunglasses", back: "red-cape", tail: "x" },
    }));
    const p = bad({ critters, cosmetics: ["crown", "sunglasses"] });
    expect(p.critters[0]?.wear).toEqual({ face: "sunglasses" });
  });

  it("counts only the things of the shop for the album", () => {
    const goal = GOALS.find((g) => g.id === "home-all");
    const p = fresh({ habitatOwned: FESTIVAL_ITEMS.map((i) => i.id) });
    expect(goal?.progress(p)).toBe(0);
    expect(goal?.target).toBe(HABITAT_ITEMS.length);
  });
});
