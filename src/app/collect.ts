/** What the gadget, shop and box screens ask of a profile. */
import { CUPS } from "../core/cups";
import { findGadget, tierOpenFrom } from "../core/gadgets";
import { canUpgrade, type Profile } from "../core/profile";
import { price, shopGadgets } from "../core/shop";

/** Owned gadgets that can go up a level right now. */
export function upgradesReady(p: Profile): string[] {
  return Object.keys(p.gadgets).filter((id) => canUpgrade(p, id).ok);
}

/** A gadget on offer that the player can pay for. */
export function shopReady(p: Profile): boolean {
  return shopGadgets(p).some((id) => p.coins >= (price(id) ?? Infinity));
}

/** Where a gadget not yet owned comes from. */
export type Source =
  { from: "cup"; name: string } | { from: "shop" } | { from: "box" };

export function sourceOf(p: Profile, id: string): Source {
  const gadget = findGadget(id);
  const opens = gadget ? tierOpenFrom[gadget.tier] : 0;
  if (opens > p.cup) return { from: "cup", name: CUPS[opens]?.name ?? "" };
  return shopGadgets(p).includes(id) ? { from: "shop" } : { from: "box" };
}
