/**
 * What is in the boxes: the surprise box (docs/design/06_prototype.md, "Rewards
 * and economy") and three special ones (docs/design/11_playtest_wishes.md, A).
 */
import { addBoxes, type BoxKind, boxesOf } from "./boxKinds";
import { COLOURS, COSMETIC_IDS, NATURAL, wearablesFrom } from "./cosmetics";
import { GADGETS, TIER_INFO, type Tier, tierOpenFrom } from "./gadgets";
import { FESTIVAL_ITEMS, HABITAT_ITEMS } from "./habitat";
import type { Profile } from "./profile";
import { cupScale } from "./rewards";
import { createRng, hashSeed, type Rng } from "./rng";
import {
  type FestivalId,
  festivalOf,
  findFestival,
  lastFestival,
} from "./season";
import { countBox } from "./tally";
import type { Gadget } from "./types";

/** Chances of a gadget, then coins; a cosmetic takes the rest. */
export const BOX_GADGET = 0.6;
export const BOX_COINS = 0.25;
/** Coins in a box before the cup scale. */
export const BOX_COIN_RANGE = [30, 60] as const;
export const TIER_ODDS: Record<Tier, number> = {
  sprout: 50,
  splash: 32,
  sparkle: 14,
  sunburst: 4,
};
/** A splash or better at least every this many gadget draws. */
export const SPLASH_PITY = 4;
/** A sparkle or better at least every this many, once open. */
export const SPARKLE_PITY = 12;
export const DUPLICATE_COINS: Record<Tier, number> = {
  sprout: 20,
  splash: 35,
  sparkle: 60,
  sunburst: 100,
};

/** The part of the Legendary Boxes with a gadget; the others have a thing. */
export const LEGENDARY_GADGET = 0.5;
/** A Legendary Box may hold a sunburst this many cups before the others. */
export const LEGENDARY_EARLY = 1;
/** In a Legendary Box once there is nothing new for it. */
export const LEGENDARY_COINS = 300;
/** The same for a Festival Box, before the cup scale. */
export const FESTIVAL_COINS = 100;
/** How often a Cute Box holds each sort of thing, while some are missing. */
export const CUTE_ODDS = { cute: 25, wear: 40, colour: 10, item: 25 } as const;

const TIERS: readonly Tier[] = ["sprout", "splash", "sparkle", "sunburst"];

/** `coins` is what was paid: the whole prize, or the price of a duplicate. */
export type Prize =
  | {
      kind: "gadget";
      id: string;
      tier: Tier;
      duplicate: boolean;
      coins: number;
    }
  | { kind: "cosmetic"; id: string; duplicate: boolean; coins: number }
  /** Something for home. */
  | { kind: "item"; id: string; duplicate: boolean; coins: number }
  | { kind: "coins"; coins: number };

export interface BoxOutcome {
  profile: Profile;
  /** Null when there was no box to open. */
  prize: Prize | null;
}

function pick<T>(rng: Rng, list: readonly T[]): T {
  return list[Math.floor(rng.next() * list.length)] as T;
}

function drawTier(p: Profile, rng: Rng): Tier {
  let pool = TIERS.filter((t) => tierOpenFrom[t] <= p.cup);
  if (p.pity.sparkle >= SPARKLE_PITY - 1 && tierOpenFrom.sparkle <= p.cup)
    pool = pool.filter((t) => t === "sparkle" || t === "sunburst");
  else if (p.pity.splash >= SPLASH_PITY - 1)
    pool = pool.filter((t) => t !== "sprout");
  let at = rng.next() * pool.reduce((sum, t) => sum + TIER_ODDS[t], 0);
  for (const t of pool) {
    at -= TIER_ODDS[t];
    if (at < 0) return t;
  }
  return pool[pool.length - 1] as Tier;
}

function coinPrize(p: Profile, rng: Rng): BoxOutcome {
  const [low, high] = BOX_COIN_RANGE;
  const base = low + Math.floor(rng.next() * (high - low + 1));
  const coins = Math.round(base * cupScale(p.cup));
  return {
    profile: { ...p, coins: p.coins + coins },
    prize: { kind: "coins", coins },
  };
}

/**
 * What a tier can give. While something new waits there or in the next tier,
 * never what everybody starts with or a gadget at its top level: a sprout then
 * turns into a new splash gadget.
 */
function drawable(p: Profile, tier: Tier): readonly Gadget[] {
  const all = GADGETS.filter((g) => g.tier === tier);
  const isNew = (g: Gadget) => p.gadgets[g.id] === undefined;
  const good = all.filter((g) => tier !== "sprout" && !isTop(p, g));
  if (good.some(isNew)) return good;
  const next = TIERS[TIERS.indexOf(tier) + 1];
  const better =
    next && tierOpenFrom[next] <= p.cup
      ? GADGETS.filter((g) => g.tier === next && isNew(g))
      : [];
  if (better.length === 0) return all;
  return good.length > 0 ? good : better;
}

const isTop = (p: Profile, { id, tier }: Gadget): boolean =>
  (p.gadgets[id] ?? 0) >= TIER_INFO[tier].topLevel;

function gadgetPrize(p: Profile, rng: Rng): BoxOutcome {
  const { id, tier } = pick(rng, drawable(p, drawTier(p, rng)));
  const rank = TIERS.indexOf(tier);
  const pity = {
    splash: rank >= 1 ? 0 : p.pity.splash + 1,
    sparkle:
      rank >= 2
        ? 0
        : tierOpenFrom.sparkle <= p.cup
          ? p.pity.sparkle + 1
          : p.pity.sparkle,
  };
  const duplicate = p.gadgets[id] !== undefined;
  const coins = duplicate ? DUPLICATE_COINS[tier] : 0;
  return {
    profile: {
      ...p,
      pity,
      coins: p.coins + coins,
      gadgets: duplicate ? p.gadgets : { ...p.gadgets, [id]: 1 },
    },
    prize: { kind: "gadget", id, tier, duplicate, coins },
  };
}

/** Fixed coins, for a box with nothing new to give. */
const paid = (p: Profile, coins: number): BoxOutcome => ({
  profile: { ...p, coins: p.coins + coins },
  prize: { kind: "coins", coins },
});

const newCosmetic = (p: Profile, id: string): BoxOutcome => ({
  profile: { ...p, cosmetics: [...p.cosmetics, id] },
  prize: { kind: "cosmetic", id, duplicate: false, coins: 0 },
});

const newItem = (p: Profile, id: string): BoxOutcome => ({
  profile: { ...p, habitatOwned: [...p.habitatOwned, id] },
  prize: { kind: "item", id, duplicate: false, coins: 0 },
});

const missing = (
  owned: readonly string[],
  things: readonly { id: string }[],
): string[] => things.map((t) => t.id).filter((id) => !owned.includes(id));

/** Always something new; with everything collected there are coins instead. */
function cosmeticPrize(p: Profile, rng: Rng): BoxOutcome {
  const fresh = COSMETIC_IDS.filter((c) => !p.cosmetics.includes(c));
  return fresh.length > 0
    ? newCosmetic(p, pick(rng, fresh))
    : coinPrize(p, rng);
}

function surpriseBox(p: Profile, rng: Rng): BoxOutcome {
  const roll = rng.next();
  if (roll < BOX_GADGET) return gadgetPrize(p, rng);
  if (roll < BOX_GADGET + BOX_COINS) return coinPrize(p, rng);
  return cosmeticPrize(p, rng);
}

function cuteBox(p: Profile, rng: Rng): BoxOutcome {
  const things: Record<keyof typeof CUTE_ODDS, string[]> = {
    cute: missing(p.cosmetics, wearablesFrom("cute")),
    wear: missing(p.cosmetics, wearablesFrom("shop")),
    colour: missing(
      p.cosmetics,
      COLOURS.filter((c) => c.id !== NATURAL),
    ),
    item: missing(p.habitatOwned, HABITAT_ITEMS),
  };
  const sorts = (Object.keys(things) as (keyof typeof things)[]).filter(
    (s) => things[s].length > 0,
  );
  let at = rng.next() * sorts.reduce((sum, s) => sum + CUTE_ODDS[s], 0);
  for (const sort of sorts) {
    at -= CUTE_ODDS[sort];
    if (at >= 0) continue;
    const id = pick(rng, things[sort]);
    return sort === "item" ? newItem(p, id) : newCosmetic(p, id);
  }
  return coinPrize(p, rng);
}

/** The gadgets a Legendary Box can still bring. */
function legendaryGadgets(p: Profile): Gadget[] {
  return GADGETS.filter(
    ({ id, tier }) =>
      p.gadgets[id] === undefined &&
      (tier === "sparkle" ||
        (tier === "sunburst" &&
          tierOpenFrom.sunburst - LEGENDARY_EARLY <= p.cup)),
  );
}

function legendaryBox(p: Profile, rng: Rng): BoxOutcome {
  const gadgets = legendaryGadgets(p);
  const things = missing(p.cosmetics, wearablesFrom("legendary"));
  if (gadgets.length === 0 && things.length === 0)
    return paid(p, LEGENDARY_COINS);
  const gadget = rng.next() < LEGENDARY_GADGET;
  if (things.length > 0 && (gadgets.length === 0 || !gadget))
    return newCosmetic(p, pick(rng, things));
  // A sunburst is as much rarer than a sparkle as in the surprise box.
  const tiers = (["sparkle", "sunburst"] as const).filter((t) =>
    gadgets.some((g) => g.tier === t),
  );
  const roll = rng.next() * tiers.reduce((sum, t) => sum + TIER_ODDS[t], 0);
  const [first, second] = tiers;
  const tier =
    second && roll >= TIER_ODDS.sparkle ? second : (first as "sparkle");
  const { id } = pick(
    rng,
    gadgets.filter((g) => g.tier === tier),
  );
  // The promises of the surprise box are not touched.
  return {
    profile: { ...p, gadgets: { ...p.gadgets, [id]: 1 } },
    prize: { kind: "gadget", id, tier, duplicate: false, coins: 0 },
  };
}

function festivalBox(p: Profile, rng: Rng, id: FestivalId): BoxOutcome {
  const { wearables } = findFestival(id);
  const wear = wearables.filter((w) => !p.cosmetics.includes(w));
  const items = missing(
    p.habitatOwned,
    FESTIVAL_ITEMS.filter((i) => i.festival === id),
  );
  const all = [...wear, ...items];
  if (all.length === 0)
    return paid(p, Math.round(FESTIVAL_COINS * cupScale(p.cup)));
  const won = pick(rng, all);
  return items.includes(won) ? newItem(p, won) : newCosmetic(p, won);
}

/** Whose things a Festival Box has: of the one that runs, or the last one. */
function festivalFor(p: Profile, day: number | undefined): FestivalId {
  if (day === undefined) return p.festival?.id ?? "winter";
  return (festivalOf(day) ?? lastFestival(day)).id;
}

/** Opens a box of a kind. The day is needed for Festival Boxes only. */
export function openBox(
  p: Profile,
  seed: number,
  kind: BoxKind = "surprise",
  day?: number,
): BoxOutcome {
  if (boxesOf(p, kind) < 1) return { profile: p, prize: null };
  const opened = addBoxes(countBox(p), kind, -1);
  const surprise = kind === "surprise";
  const rng = createRng(hashSeed(seed, 0, surprise ? "box" : `${kind}-box`));
  switch (kind) {
    case "surprise":
      return surpriseBox(opened, rng);
    case "cute":
      return cuteBox(opened, rng);
    case "legendary":
      return legendaryBox(opened, rng);
    case "festival":
      return festivalBox(opened, rng, festivalFor(p, day));
  }
}
