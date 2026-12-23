/** Surprise boxes (docs/design/06_prototype.md, "Rewards and economy"). */
import { COSMETIC_IDS } from "./cosmetics";
import { GADGETS, TIER_INFO, type Tier, tierOpenFrom } from "./gadgets";
import type { Profile } from "./profile";
import { cupScale } from "./rewards";
import { createRng, hashSeed, type Rng } from "./rng";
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
export const DUPLICATE_COSMETIC_COINS = 20;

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

function cosmeticPrize(p: Profile, rng: Rng): BoxOutcome {
  // With everything collected the box holds coins instead.
  if (COSMETIC_IDS.every((c) => p.cosmetics.includes(c)))
    return coinPrize(p, rng);
  const id = pick(rng, COSMETIC_IDS);
  const duplicate = p.cosmetics.includes(id);
  const coins = duplicate ? DUPLICATE_COSMETIC_COINS : 0;
  return {
    profile: {
      ...p,
      coins: p.coins + coins,
      cosmetics: duplicate ? p.cosmetics : [...p.cosmetics, id],
    },
    prize: { kind: "cosmetic", id, duplicate, coins },
  };
}

export function openBox(p: Profile, seed: number): BoxOutcome {
  if (p.boxes < 1) return { profile: p, prize: null };
  const rng = createRng(hashSeed(seed, 0, "box"));
  const opened = { ...countBox(p), boxes: p.boxes - 1 };
  const roll = rng.next();
  if (roll < BOX_GADGET) return gadgetPrize(opened, rng);
  if (roll < BOX_GADGET + BOX_COINS) return coinPrize(opened, rng);
  return cosmeticPrize(opened, rng);
}
