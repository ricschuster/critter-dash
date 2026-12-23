/** Hats and colours (docs/design/06_prototype.md, "Rewards and economy"). */
import { findSpecies, SPECIES } from "./critters";

export interface Hat {
  id: string;
  name: string;
  price: number;
}

export interface Colour {
  id: string;
  name: string;
  /** 0 for the free natural colour. */
  price: number;
  /** "#rrggbb" for each species id. */
  hex: Readonly<Record<string, string>>;
}

export const NATURAL = "natural";

const hat = (id: string, name: string, price: number): Hat => ({
  id,
  name,
  price,
});

export const HATS: readonly Hat[] = [
  hat("party-hat", "Party Hat", 60),
  hat("flower-crown", "Flower Crown", 80),
  hat("beanie", "Beanie", 80),
  hat("straw-hat", "Straw Hat", 100),
  hat("headphones", "Headphones", 150),
  hat("pirate-hat", "Pirate Hat", 200),
  hat("wizard-hat", "Wizard Hat", 250),
  hat("crown", "Crown", 500),
];

/** Only for full pages of the sticker album: no price, never in a box. */
export const ALBUM_HATS: readonly Hat[] = [
  hat("winners-wreath", "Winner's Wreath", 0),
  hat("propeller-cap", "Propeller Cap", 0),
  hat("heart-boppers", "Heart Boppers", 0),
  hat("pancake-hat", "Pancake Hat", 0),
];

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

export function findHat(id: string): Hat | undefined {
  return [...HATS, ...ALBUM_HATS].find((h) => h.id === id);
}

export function findColour(id: string): Colour | undefined {
  return [...COLOURS, ...ALBUM_COLOURS].find((c) => c.id === id);
}

/** Ids of everything that can be bought or found: the shop's hats and dyes. */
export const COSMETIC_IDS: readonly string[] = [
  ...HATS.map((h) => h.id),
  ...COLOURS.filter((c) => c.id !== NATURAL).map((c) => c.id),
];

export const ALBUM_COSMETIC_IDS: readonly string[] = [
  ...ALBUM_HATS,
  ...ALBUM_COLOURS,
].map((c) => c.id);

/** Null for what cannot be bought. */
export function cosmeticPrice(id: string): number | null {
  if (!COSMETIC_IDS.includes(id)) return null;
  return findHat(id)?.price ?? findColour(id)?.price ?? null;
}

/** The colour of a species in a dye; unknown dyes give the species colour. */
export function colourHex(speciesId: string, colourId: string): string {
  return (
    findColour(colourId)?.hex[speciesId] ??
    findSpecies(speciesId)?.colour ??
    "#888888"
  );
}
