/**
 * Things to wear (docs/design/11_playtest_wishes.md, B) and colours
 * (docs/design/06_prototype.md, "Rewards and economy").
 */
import { findSpecies, SPECIES } from "./critters";
import type { FestivalId } from "./season";
import type { Slot } from "./types";

/** Where a wearable comes from; only what is from the shop can be bought. */
export type WearSource = "shop" | "album" | "cute" | "legendary" | FestivalId;

export interface Wearable {
  id: string;
  name: string;
  slot: Slot;
  /** 0 for what is not for sale. */
  price: number;
  from: WearSource;
}
export type Hat = Wearable;

export const SLOTS: readonly Slot[] = ["hat", "neck", "face", "back"];

export interface Colour {
  id: string;
  name: string;
  /** 0 for the free natural colour. */
  price: number;
  /** "#rrggbb" for each species id. */
  hex: Readonly<Record<string, string>>;
}

export const NATURAL = "natural";

const sold =
  (slot: Slot) =>
  (id: string, name: string, price: number): Wearable => ({
    id,
    name,
    slot,
    price,
    from: "shop",
  });
const hat = sold("hat");
const neck = sold("neck");
const face = sold("face");
const back = sold("back");

/** Not for sale. */
const only = (
  from: WearSource,
  slot: Slot,
  id: string,
  name: string,
): Wearable => ({ id, name, slot, price: 0, from });

/** Everything there is to wear, in the order of the shop. */
export const WEARABLES: readonly Wearable[] = [
  hat("party-hat", "Party Hat", 60),
  hat("flower-crown", "Flower Crown", 80),
  hat("beanie", "Beanie", 80),
  hat("straw-hat", "Straw Hat", 100),
  hat("headphones", "Headphones", 150),
  hat("pirate-hat", "Pirate Hat", 200),
  hat("wizard-hat", "Wizard Hat", 250),
  hat("crown", "Crown", 500),
  hat("sailor-cap", "Sailor Cap", 100),
  hat("cowboy-hat", "Cowboy Hat", 120),
  hat("chef-hat", "Chef Hat", 120),
  hat("strawberry-hat", "Strawberry Hat", 150),
  hat("frog-hood", "Frog Hood", 180),
  hat("top-hat", "Top Hat", 200),
  hat("viking-helmet", "Viking Helmet", 250),
  hat("unicorn-horn", "Unicorn Horn", 300),
  neck("red-scarf", "Red Scarf", 80),
  neck("bow-tie", "Bow Tie", 80),
  neck("bandana", "Bandana", 90),
  neck("striped-scarf", "Striped Scarf", 100),
  neck("bell-collar", "Bell Collar", 100),
  neck("flower-lei", "Flower Lei", 120),
  neck("rainbow-scarf", "Rainbow Scarf", 180),
  face("round-glasses", "Round Glasses", 100),
  face("sunglasses", "Sunglasses", 120),
  face("moustache", "Moustache", 140),
  face("heart-glasses", "Heart Glasses", 150),
  face("star-glasses", "Star Glasses", 160),
  back("backpack", "Backpack", 120),
  back("red-cape", "Red Cape", 200),
  back("butterfly-wings", "Butterfly Wings", 250),
  back("balloon-bunch", "Balloon Bunch", 250),
  // For full pages of the sticker album, never in a box.
  only("album", "hat", "winners-wreath", "Winner's Wreath"),
  only("album", "hat", "propeller-cap", "Propeller Cap"),
  only("album", "hat", "heart-boppers", "Heart Boppers"),
  only("album", "hat", "pancake-hat", "Pancake Hat"),
  only("cute", "hat", "kitten-ears", "Kitten Ears"),
  only("cute", "neck", "cloud-scarf", "Cloud Scarf"),
  only("cute", "face", "daisy-glasses", "Daisy Glasses"),
  only("cute", "back", "teddy-backpack", "Teddy Backpack"),
  only("legendary", "hat", "phoenix-crown", "Phoenix Crown"),
  only("legendary", "neck", "star-necklace", "Star Necklace"),
  only("legendary", "back", "rainbow-cape", "Rainbow Cape"),
  only("legendary", "back", "dragon-wings", "Dragon Wings"),
  only("winter", "hat", "santa-hat", "Santa Hat"),
  only("winter", "hat", "antler-band", "Antler Band"),
  only("winter", "neck", "candy-scarf", "Candy Scarf"),
  only("spring", "hat", "bunny-ears", "Bunny Ears"),
  only("spring", "hat", "egg-hat", "Egg Hat"),
  only("spring", "neck", "carrot-tie", "Carrot Tie"),
  only("summer", "hat", "ice-cream-hat", "Ice Cream Hat"),
  only("summer", "face", "snorkel-mask", "Snorkel Mask"),
  only("summer", "neck", "shell-necklace", "Shell Necklace"),
  only("lantern", "hat", "witch-hat", "Witch Hat"),
  only("lantern", "hat", "pumpkin-hat", "Pumpkin Hat"),
  only("lantern", "back", "bat-cape", "Bat Cape"),
];

export const wearablesFrom = (from: WearSource): Wearable[] =>
  WEARABLES.filter((w) => w.from === from);

/** Things for one place; without `from` wherever they come from. */
export const wearablesFor = (slot: Slot, from?: WearSource): Wearable[] =>
  WEARABLES.filter((w) => w.slot === slot && (!from || w.from === from));

/** The hats of the shop. */
export const HATS: readonly Hat[] = wearablesFor("hat", "shop");

/** Only for full pages of the sticker album: no price, never in a box. */
export const ALBUM_HATS: readonly Hat[] = wearablesFor("hat", "album");

/** How much of a dye covers the species colour; the rest keeps them apart. */
const DYE = 0.75;

/** A fur colour with some of another over it. */
export function mix(base: string, dye: string, share = DYE): string {
  const channel = (hex: string, i: number) =>
    Number.parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16);
  return `#${[0, 1, 2]
    .map((i) =>
      Math.round(channel(base, i) * (1 - share) + channel(dye, i) * share)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

const colour = (
  id: string,
  name: string,
  price: number,
  dye: string | null,
): Colour => ({
  id,
  name,
  price,
  hex: Object.fromEntries(
    SPECIES.map((s) => [s.id, dye ? mix(s.colour, dye) : s.colour]),
  ),
});

export const COLOURS: readonly Colour[] = [
  colour(NATURAL, "Natural", 0, null),
  colour("sunny", "Sunny", 80, "#f7c531"),
  colour("minty", "Minty", 80, "#5fd6a5"),
  colour("berry", "Berry", 80, "#c2457d"),
  colour("sky", "Sky", 120, "#5ab7f2"),
  colour("midnight", "Midnight", 150, "#2b2f6b"),
  colour("golden", "Golden", 600, "#e8b000"),
];

/** Only for a full album page, like the album's hats. */
export const ALBUM_COLOURS: readonly Colour[] = [
  colour("pearl", "Pearl", 0, "#f6f0ff"),
];

/** Anything to wear, in any place. */
export function findWearable(id: string): Wearable | undefined {
  return WEARABLES.find((w) => w.id === id);
}

/** Any hat, also one that is not for sale; nothing for another place. */
export function findHat(id: string): Hat | undefined {
  return WEARABLES.find((w) => w.id === id && w.slot === "hat");
}

export function findColour(id: string): Colour | undefined {
  return [...COLOURS, ...ALBUM_COLOURS].find((c) => c.id === id);
}

/** Ids of all that can be bought: what the shop has to wear, and its dyes. */
export const COSMETIC_IDS: readonly string[] = [
  ...wearablesFrom("shop").map((w) => w.id),
  ...COLOURS.filter((c) => c.id !== NATURAL).map((c) => c.id),
];

export const ALBUM_COSMETIC_IDS: readonly string[] = [
  ...ALBUM_HATS,
  ...ALBUM_COLOURS,
].map((c) => c.id);

/** A wearable or a dye that a player can own (`Profile.cosmetics`). */
export const isCosmetic = (id: string): boolean =>
  id !== NATURAL &&
  (findWearable(id) !== undefined || findColour(id) !== undefined);

/** Null for what cannot be bought. */
export function cosmeticPrice(id: string): number | null {
  if (!COSMETIC_IDS.includes(id)) return null;
  return findWearable(id)?.price ?? findColour(id)?.price ?? null;
}

/** The colour of a species in a dye; unknown dyes give the species colour. */
export function colourHex(speciesId: string, colourId: string): string {
  return (
    findColour(colourId)?.hex[speciesId] ??
    findSpecies(speciesId)?.colour ??
    "#888888"
  );
}
