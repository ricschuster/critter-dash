/**
 * The visitor of the day (docs/design/10_release_quality.md, T4): who comes
 * when, and whom a player has met. A day is a whole number that the app makes
 * from the device's date; nothing here knows what time it is.
 */
import { colourHex } from "./cosmetics";
import { SPECIES } from "./critters";
import { shuffle } from "./modes/rivals";
import { createRng, hashSeed } from "./rng";
import type { Critter } from "./types";

export interface Guest {
  id: string;
  name: string;
  speciesId: string;
  hat: string;
  /** Id of a colour. */
  colour: string;
}

export interface VisitorState {
  /** The day of the last present; 0 before the first. */
  day: number;
  /** Guest ids, in the order they were met. */
  met: string[];
}

export const emptyVisitor = (): VisitorState => ({ day: 0, met: [] });

const guest = (
  name: string,
  speciesId: string,
  hat: string,
  colour: string,
): Guest => ({ id: name.toLowerCase(), name, speciesId, hat, colour });

/**
 * Two of each species, in the hats and colours of the shop. The friends of the
 * festivals are none: they come only while their festival runs.
 */
export const GUESTS: readonly Guest[] = [
  guest("Biscuit", "beaver", "straw-hat", "natural"),
  guest("Captain", "beaver", "pirate-hat", "sky"),
  guest("Rosie", "fox", "flower-crown", "natural"),
  guest("Merlin", "fox", "wizard-hat", "midnight"),
  guest("Pixel", "flying-squirrel", "headphones", "minty"),
  guest("Ziggy", "flying-squirrel", "party-hat", "berry"),
  guest("Admiral", "otter", "pirate-hat", "natural"),
  guest("Lagoon", "otter", "flower-crown", "sky"),
  guest("Duchess", "hare", "crown", "natural"),
  guest("Disco", "hare", "headphones", "berry"),
  guest("Newton", "goat", "wizard-hat", "natural"),
  guest("Yodel", "goat", "beanie", "minty"),
  guest("Waffle", "red-panda", "beanie", "natural"),
  guest("Mango", "red-panda", "straw-hat", "sunny"),
  guest("Popcorn", "puffin", "party-hat", "natural"),
  guest("Majesty", "puffin", "crown", "midnight"),
  guest("Pudding", "hedgehog", "beanie", "natural"),
  guest("Cactus", "hedgehog", "flower-crown", "minty"),
  guest("Glimmer", "barn-owl", "wizard-hat", "natural"),
  guest("Melody", "barn-owl", "headphones", "sky"),
  guest("Grandpa", "turtle", "straw-hat", "natural"),
  guest("Goldie", "turtle", "pirate-hat", "golden"),
  guest("Prince", "frog", "crown", "natural"),
  guest("Gumdrop", "frog", "party-hat", "berry"),
  guest("Snuggle", "koala", "beanie", "sky"),
  guest("Bloom", "koala", "flower-crown", "natural"),
  guest("Echo", "bat", "headphones", "natural"),
  guest("Spooky", "bat", "wizard-hat", "berry"),
  guest("Truffles", "pig", "flower-crown", "natural"),
  guest("Hamlet", "pig", "crown", "sky"),
  guest("Dakota", "cougar", "straw-hat", "natural"),
  guest("Bandit", "cougar", "pirate-hat", "midnight"),
  guest("Rumble", "lion", "crown", "natural"),
  guest("Groove", "lion", "headphones", "berry"),
  guest("Snowball", "penguin", "beanie", "natural"),
  guest("Igloo", "penguin", "party-hat", "sky"),
  guest("Coco", "monkey", "flower-crown", "natural"),
  guest("Bongo", "monkey", "headphones", "golden"),
  guest("Marble", "seal", "beanie", "natural"),
  guest("Snorkel", "seal", "pirate-hat", "midnight"),
  guest("Squiggle", "octopus", "crown", "natural"),
  guest("Inky", "octopus", "wizard-hat", "berry"),
];

export const findGuest = (id: string): Guest | undefined =>
  GUESTS.find((g) => g.id === id);

const mod = (a: number, n: number): number => ((a % n) + n) % n;

/** The half of the species that a tour starts with; it ends with the other. */
const isEarly = (g: Guest): boolean =>
  SPECIES.findIndex((s) => s.id === g.speciesId) < SPECIES.length / 2;

/**
 * Every guest once, in an order of its own for each tour. Never the same
 * species two days running, from one tour to the next either.
 */
function tour(n: number): readonly Guest[] {
  const rng = createRng(hashSeed(n, 0, "guests"));
  for (;;) {
    const order = shuffle(rng, GUESTS);
    if (
      isEarly(order[0] as Guest) &&
      !isEarly(order.at(-1) as Guest) &&
      order.every((g, i) => g.speciesId !== order[i + 1]?.speciesId)
    )
      return order;
  }
}

/** The same for everybody on that day, so a family can talk about it. */
export function guestOf(day: number): Guest {
  const at = mod(day, GUESTS.length);
  return tour(Math.floor(day / GUESTS.length))[at] as Guest;
}

/** Beside a critter that looks the same it comes in another colour. */
export function guestCritter(
  { id, name, speciesId, hat, colour }: Guest,
  beside?: Pick<Critter, "speciesId" | "colour">,
): Omit<Critter, "stats"> {
  const hex = (c: string) => colourHex(speciesId, c);
  const same = beside?.speciesId === speciesId && beside.colour === hex(colour);
  const other = colour === "sky" ? "sunny" : "sky";
  return {
    id: `guest-${id}`,
    name,
    speciesId,
    hat,
    colour: hex(same ? other : colour),
  };
}

/** The first race of a day brings a present, whichever day was the last. */
export const presentWaits = (
  p: { visitor: VisitorState },
  day: number,
): boolean => p.visitor.day !== day;

/** Raced with a guest on a day. */
export function meetGuest(state: VisitorState, day: number): VisitorState {
  const { id } = guestOf(day);
  const met = state.met.includes(id) ? state.met : [...state.met, id];
  return { day, met };
}
