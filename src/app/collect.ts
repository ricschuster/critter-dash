/** What the gadget, shop and box screens ask of a profile. */
import { COLOURS, HATS, NATURAL } from "../core/cosmetics";
import { CUPS } from "../core/cups";
import { findGadget, tierOpenFrom } from "../core/gadgets";
import { HABITAT_ITEMS } from "../core/habitat";
import { canUpgrade, type Profile } from "../core/profile";
import { markHintSeen } from "../core/rewards";
import { price, shopGadgets } from "../core/shop";

/** Owned gadgets that can go up a level right now. */
export function upgradesReady(p: Profile): string[] {
  return Object.keys(p.gadgets).filter((id) => canUpgrade(p, id).ok);
}

const itemHint = (id: string) => `shop-${id}`;

/** Things for the meadow that can be paid for and were not yet pointed at. */
export function newInReach(p: Profile): string[] {
  return HABITAT_ITEMS.filter(
    (i) =>
      p.coins >= i.price &&
      !p.habitatOwned.includes(i.id) &&
      !p.seenHints.includes(itemHint(i.id)),
  ).map((i) => i.id);
}

/** The player saw the shop: its badge does not count these again. */
export function markReachSeen(p: Profile): Profile {
  return newInReach(p).reduce((q, id) => markHintSeen(q, itemHint(id)), p);
}

/** A gadget on offer, or a new thing for the meadow, that they can pay for. */
export function shopReady(p: Profile): boolean {
  return (
    shopGadgets(p).some((id) => p.coins >= (price(id) ?? Infinity)) ||
    newInReach(p).length > 0
  );
}

export type ShopTab = "gadgets" | "hats" | "colours" | "home";

/**
 * Where the shop opens: at what gave it its mark, else at the first tab with
 * something the player can pay for, else at one that is not sold out.
 */
export function shopTab(p: Profile): ShopTab {
  const prices: Record<ShopTab, number[]> = {
    gadgets: shopGadgets(p).map((id) => price(id) ?? Infinity),
    hats: HATS.filter((h) => !p.cosmetics.includes(h.id)).map((h) => h.price),
    colours: COLOURS.filter(
      (c) => c.id !== NATURAL && !p.cosmetics.includes(c.id),
    ).map((c) => c.price),
    home: HABITAT_ITEMS.filter((i) => !p.habitatOwned.includes(i.id)).map(
      (i) => i.price,
    ),
  };
  const canPay = (tab: ShopTab) => prices[tab].some((c) => c <= p.coins);
  if (canPay("gadgets")) return "gadgets";
  if (newInReach(p).length > 0) return "home";
  const tabs = ["hats", "colours", "home"] as const;
  return (
    tabs.find(canPay) ??
    (["gadgets", ...tabs] as const).find((t) => prices[t].length > 0) ??
    "hats"
  );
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
