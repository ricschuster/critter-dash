/** The shop, gadget upgrades and wearing cosmetics. */
import {
  COSMETIC_IDS,
  cosmeticPrice,
  findColour,
  findHat,
  NATURAL,
} from "./cosmetics";
import { findGadget, GADGETS, type Tier, tierOpenFrom } from "./gadgets";
import { canUpgrade, findOwned, type Profile } from "./profile";
import { hashSeed } from "./rng";

export const GADGET_PRICES: Record<Tier, number> = {
  sprout: 120,
  splash: 250,
  sparkle: 500,
  sunburst: 1000,
};
export const SHOP_GADGETS = 3;

/** Shop price of a gadget or a cosmetic; null for anything else. */
export function price(id: string): number | null {
  const gadget = findGadget(id);
  return gadget ? GADGET_PRICES[gadget.tier] : cosmeticPrice(id);
}

/**
 * Up to three open gadgets not yet owned. The order is shuffled by the races
 * run, so it changes after a race and buying one keeps the others on show.
 */
export function shopGadgets(p: Profile): string[] {
  const order = (id: string) => hashSeed(p.racesRun, 0, `shop ${p.id} ${id}`);
  return GADGETS.filter(
    (g) => tierOpenFrom[g.tier] <= p.cup && p.gadgets[g.id] === undefined,
  )
    .map((g) => g.id)
    .sort((a, b) => order(a) - order(b))
    .slice(0, SHOP_GADGETS);
}

export function upgradeGadget(p: Profile, id: string): Profile {
  const { ok, cost, level } = canUpgrade(p, id);
  if (!ok || cost === null) return p;
  return {
    ...p,
    coins: p.coins - cost,
    gadgets: { ...p.gadgets, [id]: level + 1 },
  };
}

export function buyGadget(p: Profile, id: string): Profile {
  const cost = price(id);
  if (cost === null || p.coins < cost || !shopGadgets(p).includes(id)) return p;
  return { ...p, coins: p.coins - cost, gadgets: { ...p.gadgets, [id]: 1 } };
}

export function buyCosmetic(p: Profile, id: string): Profile {
  const cost = cosmeticPrice(id);
  if (!COSMETIC_IDS.includes(id) || cost === null) return p;
  if (p.coins < cost || p.cosmetics.includes(id)) return p;
  return { ...p, coins: p.coins - cost, cosmetics: [...p.cosmetics, id] };
}

/** Puts an owned hat or colour on an owned critter; null takes the hat off. */
export function wear(
  p: Profile,
  speciesId: string,
  cosmeticId: string | null,
): Profile {
  const critter = findOwned(p, speciesId);
  if (!critter) return p;
  if (
    cosmeticId !== null &&
    cosmeticId !== NATURAL &&
    !p.cosmetics.includes(cosmeticId)
  )
    return p;
  let next = critter;
  if (cosmeticId === null) next = { ...critter, hat: null };
  else if (findHat(cosmeticId)) next = { ...critter, hat: cosmeticId };
  else if (findColour(cosmeticId)) next = { ...critter, colour: cosmeticId };
  else return p;
  return { ...p, critters: p.critters.map((c) => (c === critter ? next : c)) };
}
