import { describe, expect, it } from "vitest";
import {
  COLOURS,
  COSMETIC_IDS,
  colourHex,
  HATS,
} from "../../src/core/cosmetics";
import { SPECIES } from "../../src/core/critters";
import { CUPS } from "../../src/core/cups";
import { findGadget, GADGETS, gadgetAtLevel } from "../../src/core/gadgets";
import {
  activeOwned,
  applyRace,
  applyTraining,
  bestOwnedGadget,
  buyCosmetic,
  buyGadget,
  canUpgrade,
  ceilingFor,
  chooseGadget,
  cupUnlocked,
  DUPLICATE_COINS,
  markHintSeen,
  matchScore,
  newProfile,
  openBox,
  type Profile,
  price,
  raceUnlocked,
  selectCritter,
  shopGadgets,
  toRaceCritter,
  upgradeGadget,
  weakestSkill,
  wear,
} from "../../src/core/progress";

const fresh = (): Profile => newProfile("p1", "Kit", "fox");

const withStat = (p: Profile, run: number): Profile => ({
  ...p,
  critters: p.critters.map((c) =>
    c.speciesId === p.activeCritter ? { ...c, stats: { ...c.stats, run } } : c,
  ),
});

/** A profile about to run the final of a cup. */
const atFinal = (cup: number): Profile => ({
  ...fresh(),
  cup,
  steps: CUPS.map((_, i) => (i < cup ? 5 : i === cup ? 4 : 0)),
});

describe("a new profile", () => {
  it("has three starters and the sprout gadgets", () => {
    const p = fresh();
    expect(p.critters.map((c) => c.speciesId)).toEqual([
      "beaver",
      "fox",
      "flying-squirrel",
    ]);
    expect(p.activeCritter).toBe("fox");
    expect(Object.keys(p.gadgets)).toEqual([
      "puff-floaties",
      "acorn-skates",
      "sticky-mitts",
      "leaf-kite",
    ]);
    expect(ceilingFor(p)).toBe(20);
    expect(newProfile("p2", "A", "nobody").face).toBe("beaver");
  });
});

describe("training", () => {
  it("pays effort: more for more stars, the most in the last cup", () => {
    const gains = ([1, 2, 3] as const).map(
      (stars) => applyTraining(withStat(fresh(), 5), "run", stars).gained,
    );
    expect(gains).toEqual([2, 3, 5]);
    const first = applyTraining(withStat(fresh(), 5), "run", 3);
    expect(activeOwned(first.profile).stats.run).toBe(10);
    const night = { ...atFinal(5) };
    expect(applyTraining(withStat(night, 10), "run", 1).gained).toBe(3);
  });
  it("halves, rounding up, from 75% and stops at the ceiling", () => {
    expect(applyTraining(withStat(fresh(), 14), "run", 3).gained).toBe(5);
    expect(applyTraining(withStat(fresh(), 15), "run", 3).gained).toBe(3);
    expect(applyTraining(withStat(fresh(), 15), "run", 2).gained).toBe(2);
    expect(applyTraining(withStat(fresh(), 19), "run", 3).gained).toBe(1);
  });
  it("pays coins at the ceiling", () => {
    const out = applyTraining(withStat(fresh(), 20), "run", 3);
    expect([out.gained, out.coins, out.profile.coins]).toEqual([0, 15, 15]);
  });
  it("ignores stars out of range and trains the chosen critter only", () => {
    const p = fresh();
    expect(applyTraining(p, "run", 4 as never).profile).toBe(p);
    const q = selectCritter(p, "beaver");
    const out = applyTraining(q, "climb", 1).profile;
    expect(out.critters[0]?.stats.climb).toBe(6);
    expect(out.critters[1]).toBe(p.critters[1]);
    expect(selectCritter(p, "puffin")).toBe(p);
    expect(weakestSkill(p, "beaver")).toBe("climb");
  });
});

describe("races", () => {
  it("unlock the next step, and keep cleared ones open", () => {
    const p = fresh();
    expect(raceUnlocked(p, 0, 0)).toBe(true);
    expect(raceUnlocked(p, 0, 1)).toBe(false);
    expect(cupUnlocked(p, 1)).toBe(false);
    expect(applyRace(p, 0, 1, 1).profile).toBe(p);
    expect(applyRace(p, 1, 0, 1).profile).toBe(p);
    expect(applyRace(p, 0, 0, 0).profile).toBe(p);
  });
  it("advance on a top 3 with a box, once", () => {
    const out = applyRace(fresh(), 0, 0, 3);
    expect(out).toMatchObject({ coins: 15, boxes: 1, advanced: true });
    expect(out.profile.steps[0]).toBe(1);
    const again = applyRace(out.profile, 0, 0, 1);
    expect(again).toMatchObject({ coins: 30, boxes: 0, advanced: false });
    expect(again.profile.racesRun).toBe(2);
  });
  it("pay a few coins for losing, more in later cups", () => {
    expect(applyRace(fresh(), 0, 0, 6)).toMatchObject({
      coins: 5,
      advanced: false,
    });
    expect(applyRace(atFinal(2), 2, 0, 1).coins).toBe(45);
    expect(applyRace(atFinal(3), 3, 0, 2).coins).toBe(35);
  });
  it("need a win in the final, which opens the next cup and its species", () => {
    const second = applyRace(atFinal(0), 0, 4, 2);
    expect(second).toMatchObject({ advanced: false, cupWon: false });
    const won = applyRace(atFinal(0), 0, 4, 1);
    expect(won).toMatchObject({
      coins: 130,
      boxes: 2,
      cupWon: true,
      newSpecies: "otter",
    });
    expect(won.profile.cup).toBe(1);
    expect(won.profile.trophies).toEqual(["meadow"]);
    expect(won.profile.critters[3]?.stats).toEqual({
      run: 19,
      swim: 19,
      climb: 19,
      fly: 19,
    });
    expect(applyRace(won.profile, 0, 4, 1)).toMatchObject({
      cupWon: false,
      newSpecies: null,
      boxes: 0,
    });
  });
  it("end with the last cup", () => {
    const won = applyRace(atFinal(5), 5, 4, 1);
    expect(won.newSpecies).toBeNull();
    expect(won.profile.cup).toBe(5);
    expect(won.profile.steps[5]).toBe(5);
    expect(won.profile.trophies).toContain("night");
  });
});

describe("boxes", () => {
  const boxed = (extra: Partial<Profile> = {}): Profile => ({
    ...fresh(),
    boxes: 1,
    ...extra,
  });

  it("do nothing without a box, and repeat for a seed", () => {
    const p = fresh();
    expect(openBox(p, 1)).toEqual({ profile: p, prize: null });
    expect(openBox(boxed(), 7)).toEqual(openBox(boxed(), 7));
  });
  it("keep the odds and the pity promises", () => {
    let p = boxed({ cup: 1 });
    const kinds = { gadget: 0, coins: 0, cosmetic: 0, item: 0 };
    let noSplash = 0;
    let noSparkle = 0;
    for (let seed = 0; seed < 4000; seed++) {
      const out = openBox({ ...p, boxes: 1 }, seed);
      const prize = out.prize;
      if (!prize) throw new Error("no prize");
      kinds[prize.kind]++;
      if (prize.kind === "gadget") {
        expect(prize.tier).not.toBe("sunburst");
        noSplash = prize.tier === "sprout" ? noSplash + 1 : 0;
        noSparkle = prize.tier === "sparkle" ? 0 : noSparkle + 1;
        expect(noSplash).toBeLessThan(4);
        expect(noSparkle).toBeLessThan(12);
        expect(prize.coins).toBe(
          prize.duplicate ? DUPLICATE_COINS[prize.tier] : 0,
        );
      }
      p = out.profile;
    }
    expect(kinds.gadget / 4000).toBeCloseTo(0.6, 1);
    expect(kinds.cosmetic).toBeGreaterThan(0);
    expect(kinds.item).toBe(0);
  });
  it("are never empty with everything collected", () => {
    const full = boxed({
      cup: 5,
      cosmetics: [...COSMETIC_IDS],
      gadgets: Object.fromEntries(GADGETS.map((g) => [g.id, 1])),
    });
    for (let seed = 0; seed < 300; seed++) {
      const { prize, profile } = openBox(full, seed);
      expect(prize?.coins).toBeGreaterThan(0);
      expect(profile.coins).toBe(prize?.coins);
      expect(prize?.kind).not.toBe("cosmetic");
    }
  });
});

describe("the shop", () => {
  it("offers three open gadgets not owned, changing with races", () => {
    const p = fresh();
    const offers = shopGadgets(p);
    expect(offers).toHaveLength(3);
    for (const id of offers) expect(findGadget(id)?.tier).toBe("splash");
    const seen = new Set<string>();
    for (let n = 0; n < 20; n++)
      seen.add(shopGadgets({ ...p, cup: 5, racesRun: n }).join());
    expect(seen.size).toBeGreaterThan(5);
  });
  it("sells an offered gadget and keeps the others on show", () => {
    const p = { ...fresh(), coins: 300 };
    const [a, b, c] = shopGadgets(p) as [string, string, string];
    const q = buyGadget(p, a);
    expect([q.coins, q.gadgets[a]]).toEqual([50, 1]);
    expect(shopGadgets(q)).toEqual(expect.arrayContaining([b, c]));
    expect(buyGadget(q, b)).toBe(q);
    expect(buyGadget(p, "comet-carrot")).toBe(p);
    expect(buyGadget(p, "nope")).toBe(p);
  });
  it("upgrades to the top level and no further", () => {
    const p = { ...fresh(), coins: 1000 };
    expect(canUpgrade(p, "leaf-kite")).toMatchObject({ ok: true, cost: 40 });
    const q = upgradeGadget(p, "leaf-kite");
    expect([q.coins, q.gadgets["leaf-kite"]]).toEqual([960, 2]);
    const top = { ...p, gadgets: { ...p.gadgets, "leaf-kite": 4 } };
    expect(canUpgrade(top, "leaf-kite").reason).toBe("top");
    expect(upgradeGadget(top, "leaf-kite")).toBe(top);
    expect(canUpgrade(fresh(), "leaf-kite").reason).toBe("coins");
    expect(canUpgrade(p, "comet-carrot").reason).toBe("not-owned");
  });
  it("sells cosmetics once, and they are worn per critter", () => {
    const p = { ...fresh(), coins: 200 };
    const q = buyCosmetic(buyCosmetic(p, "party-hat"), "sunny");
    expect([q.coins, q.cosmetics]).toEqual([60, ["party-hat", "sunny"]]);
    expect(buyCosmetic(q, "party-hat")).toBe(q);
    expect(buyCosmetic(q, "crown")).toBe(q);
    expect(buyCosmetic(q, "natural")).toBe(q);
    const r = wear(wear(q, "fox", "party-hat"), "fox", "sunny");
    expect(activeOwned(r)).toMatchObject({
      hat: "party-hat",
      colour: "sunny",
    });
    expect(r.critters[0]?.hat).toBeNull();
    const critter = toRaceCritter(r, activeOwned(r));
    expect(critter.hat).toBe("party-hat");
    expect(critter.colour).toBe(colourHex("fox", "sunny"));
    expect(critter.stats).toEqual(activeOwned(r).stats);
    expect(activeOwned(wear(r, "fox", null)).hat).toBeNull();
    expect(activeOwned(wear(r, "fox", "natural")).colour).toBe("natural");
    expect(wear(q, "fox", "crown")).toBe(q);
    expect(wear(q, "puffin", "sunny")).toBe(q);
    expect(toRaceCritter(p, activeOwned(p)).colour).toBe("#e8661c");
  });
  it("has the prices of the note", () => {
    expect(price("puff-floaties")).toBe(120);
    expect(price("comet-carrot")).toBe(1000);
    expect(price("golden")).toBe(600);
    expect(price("natural")).toBeNull();
    expect(price("nope")).toBeNull();
    expect(HATS).toHaveLength(16);
    expect(COLOURS).toHaveLength(7);
    for (const s of SPECIES) {
      const hexes = COLOURS.map((c) => c.hex[s.id]);
      for (const hex of hexes) expect(hex).toMatch(/^#[0-9a-f]{6}$/);
      expect(new Set(hexes).size).toBe(7);
    }
  });
});

describe("gadget choice", () => {
  const track = CUPS[0]?.races[1]?.track;
  if (!track) throw new Error("track");

  it("scores a gadget by the seconds it saves", () => {
    const swim = matchScore(gadgetAtLevel("puff-floaties", 1), track);
    expect(swim).toBeGreaterThan(0);
    expect(matchScore(gadgetAtLevel("leaf-kite", 1), track)).toBe(0);
    expect(bestOwnedGadget(fresh(), track)?.id).toBe("puff-floaties");
    expect(bestOwnedGadget({ ...fresh(), gadgets: {} }, track)).toBeNull();
  });
  it("remembers the gadget and hints", () => {
    const p = fresh();
    expect(chooseGadget(p, "leaf-kite").lastGadget).toBe("leaf-kite");
    expect(chooseGadget(p, "comet-carrot")).toBe(p);
    const q = markHintSeen(p, "train");
    expect(q.seenHints).toEqual(["train"]);
    expect(markHintSeen(q, "train")).toBe(q);
  });
});
