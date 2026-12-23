/** The shop, gadget upgrades and wearing cosmetics. */
import {
  COSMETIC_IDS,
  cosmeticPrice,
  findColour,
  findWearable,
  NATURAL,
} from "./cosmetics";
import { findGadget, GADGETS, type Tier, tierOpenFrom } from "./gadgets";
import {
  canUpgrade,
  findOwned,
  type OwnedCritter,
  type Profile,
} from "./profile";
import { hashSeed } from "./rng";
import type { Slot } from "./types";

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

/** A critter with a wearable or colour on, owned or not: also for trying on. */
export function dressed(critter: OwnedCritter, id: string): OwnedCritter {
  const thing = findWearable(id);
  if (!thing) return findColour(id) ? { ...critter, colour: id } : critter;
  const { slot } = thing;
  return slot === "hat"
    ? { ...critter, hat: id }
    : { ...critter, wear: { ...critter.wear, [slot]: id } };
}

/** What a critter wears in a place. */
export const wornIn = (critter: OwnedCritter, slot: Slot): string | null =>
  (slot === "hat" ? critter.hat : critter.wear?.[slot]) ?? null;

/** It has this wearable or colour on. */
export function isWorn(critter: OwnedCritter, id: string): boolean {
  const slot = findWearable(id)?.slot;
  return slot ? wornIn(critter, slot) === id : critter.colour === id;
}

const changed = (p: Profile, from: OwnedCritter, to: OwnedCritter): Profile =>
  from === to
    ? p
    : { ...p, critters: p.critters.map((c) => (c === from ? to : c)) };

/** Puts an owned wearable or colour on an owned critter; null: no hat. */
export function wear(
  p: Profile,
  speciesId: string,
  cosmeticId: string | null,
): Profile {
  if (cosmeticId === null) return takeOff(p, speciesId, "hat");
  const critter = findOwned(p, speciesId);
  if (!critter) return p;
  if (cosmeticId !== NATURAL && !p.cosmetics.includes(cosmeticId)) return p;
  return changed(p, critter, dressed(critter, cosmeticId));
}

/** Nothing in this place any more; the thing stays owned. */
export function takeOff(p: Profile, speciesId: string, slot: Slot): Profile {
  const critter = findOwned(p, speciesId);
  if (!critter || wornIn(critter, slot) === null) return p;
  if (slot === "hat") return changed(p, critter, { ...critter, hat: null });
  const { wear: worn, ...bare } = critter;
  const { [slot]: _, ...rest } = worn ?? {};
  const some = Object.keys(rest).length > 0;
  return changed(p, critter, some ? { ...bare, wear: rest } : bare);
}
