/** What the gadget, shop and box screens ask of a profile. */
import {
  ALBUM_COLOURS,
  COLOURS,
  findWearable,
  NATURAL,
  SLOTS,
  WEARABLES,
  type Wearable,
  type WearSource,
  wearablesFor,
  wearablesFrom,
} from "../core/cosmetics";
import { CUPS } from "../core/cups";
import { findGadget, tierOpenFrom } from "../core/gadgets";
import { FESTIVAL_ITEMS, HABITAT_ITEMS } from "../core/habitat";
import { canUpgrade, type Profile } from "../core/profile";
import { markHintSeen } from "../core/rewards";
import { price, shopGadgets } from "../core/shop";
import type { Slot } from "../core/types";
import type { IconName } from "../ui/kit";

/** The four places to wear something, as the screens name them. */
export const PLACES: readonly { slot: Slot; name: string; icon: IconName }[] = [
  { slot: "hat", name: "Head", icon: "hat" },
  { slot: "neck", name: "Neck", icon: "neck" },
  { slot: "face", name: "Face", icon: "face" },
  { slot: "back", name: "Back", icon: "back-wear" },
];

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

export type ShopTab = "gadgets" | "wear" | "colours" | "home";

/**
 * Where the shop opens: at what gave it its mark, else at the first tab with
 * something the player can pay for, else at one that is not sold out.
 */
export function shopTab(p: Profile): ShopTab {
  const prices: Record<ShopTab, number[]> = {
    gadgets: shopGadgets(p).map((id) => price(id) ?? Infinity),
    wear: wearablesFrom("shop")
      .filter((w) => !p.cosmetics.includes(w.id))
      .map((w) => w.price),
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
  const tabs = ["wear", "colours", "home"] as const;
  return (
    tabs.find(canPay) ??
    (["gadgets", ...tabs] as const).find((t) => prices[t].length > 0) ??
    "wear"
  );
}

/** The place the "Wear" tab opens at, by the same rule as the tab. */
export function shopPlace(p: Profile): Slot {
  const wanted = (slot: Slot) =>
    wearablesFor(slot, "shop").filter((w) => !p.cosmetics.includes(w.id));
  return (
    SLOTS.find((s) => wanted(s).some((w) => w.price <= p.coins)) ??
    SLOTS.find((s) => wanted(s).length > 0) ??
    "hat"
  );
}

/** What a player has to wear in a place, in the order of the list. */
export const wardrobe = (p: Profile, slot: Slot): Wearable[] =>
  wearablesFor(slot).filter((w) => p.cosmetics.includes(w.id));

/** What the shop shows for a place: won things first, then what it sells. */
export const wearShelf = (p: Profile, slot: Slot): Wearable[] => [
  ...wardrobe(p, slot).filter((w) => w.from !== "shop"),
  ...wearablesFor(slot, "shop"),
];

/** How many they have for a place, of all there are, for sale or not. */
export const wearCount = (p: Profile, slot: Slot) => ({
  have: wardrobe(p, slot).length,
  of: wearablesFor(slot).length,
});

/** Where a thing to wear, a colour or a home thing is from; null: the shop. */
export function wonFrom(id: string): Exclude<WearSource, "shop"> | null {
  const from = findWearable(id)?.from;
  if (from) return from === "shop" ? null : from;
  if (ALBUM_COLOURS.some((c) => c.id === id)) return "album";
  return FESTIVAL_ITEMS.find((i) => i.id === id)?.festival ?? null;
}

/** The ways to win what is still missing for a place; any festival is one. */
export function morePlaces(
  p: Profile,
  slot: Slot,
): ("album" | "cute" | "legendary" | "festival")[] {
  const left = WEARABLES.filter(
    (w) => w.slot === slot && !p.cosmetics.includes(w.id),
  ).map((w) => w.from);
  const special = (["album", "cute", "legendary"] as const).filter((from) =>
    left.includes(from),
  );
  const festive = left.some(
    (f) => f !== "shop" && !["album", "cute", "legendary"].includes(f),
  );
  return festive ? [...special, "festival"] : special;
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
