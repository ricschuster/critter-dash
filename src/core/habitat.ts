/**
 * The home habitat (docs/design/06_prototype.md, "Home habitat"): six spots in
 * the meadow, each with one item or its plain default. Items are per player
 * and never change stats. Actions that are not allowed return the same profile.
 */
import type { Profile } from "./profile";
import type { FestivalId } from "./season";

export type HabitatSpot = "house" | "water" | "tree" | "play" | "path" | "sky";

export const HABITAT_SPOTS: readonly HabitatSpot[] = [
  "house",
  "water",
  "tree",
  "play",
  "path",
  "sky",
];

/** What stands on each spot; null is the plain default. */
export type Habitat = Record<HabitatSpot, string | null>;

export interface HabitatItem {
  id: string;
  name: string;
  spot: HabitatSpot;
  price: number;
}

/** From the present track or a Festival Box; never for sale. */
export interface FestivalItem extends HabitatItem {
  festival: FestivalId;
}

const item = (
  spot: HabitatSpot,
  id: string,
  name: string,
  price: number,
): HabitatItem => ({ id, name, spot, price });

/** Three for each spot, cheapest first. */
export const HABITAT_ITEMS: readonly HabitatItem[] = [
  item("house", "log-house", "Snuggle Log", 250),
  item("house", "mushroom-cottage", "Toadstool Cottage", 450),
  item("house", "tree-house", "Treetop Den", 800),
  item("water", "duck-pond", "Quacky Pond", 150),
  item("water", "bubble-spring", "Bubble Spring", 300),
  item("water", "waterfall", "Giggle Falls", 500),
  item("tree", "sunflower", "Sunny Giant", 100),
  item("tree", "apple-tree", "Rosy Apple Tree", 150),
  item("tree", "blossom-tree", "Blossom Cloud", 250),
  item("play", "seesaw", "Wobble Plank", 150),
  item("play", "swing", "Whoosh Swing", 200),
  item("play", "slide", "Zippy Slide", 350),
  item("path", "stepping-stones", "Hop Stones", 100),
  item("path", "shell-path", "Seashell Trail", 200),
  item("path", "lantern-path", "Lantern Lane", 300),
  item("sky", "kites", "Kite Friends", 200),
  item("sky", "balloon", "Drifty Balloon", 550),
  item("sky", "rainbow", "Pocket Rainbow", 700),
];

/** Apart from the others, as the shop and "own all" are about those. */
export const FESTIVAL_ITEMS: readonly FestivalItem[] = [
  {
    ...item("tree", "christmas-tree", "Christmas Tree", 0),
    festival: "winter",
  },
  { ...item("play", "egg-nest", "Egg Nest", 0), festival: "spring" },
  { ...item("play", "sand-castle", "Sand Castle", 0), festival: "summer" },
  { ...item("path", "jack-lantern", "Jack Lantern", 0), festival: "lantern" },
];

/** Of the shop or of a festival. */
export function findHabitatItem(id: string): HabitatItem | undefined {
  return [...HABITAT_ITEMS, ...FESTIVAL_ITEMS].find((i) => i.id === id);
}

export function emptyHabitat(): Habitat {
  return {
    house: null,
    water: null,
    tree: null,
    play: null,
    path: null,
    sky: null,
  };
}

/** Pays for an item of the shop not yet owned. It is placed with `placeHabitatItem`. */
export function buyHabitatItem(p: Profile, id: string): Profile {
  const found = HABITAT_ITEMS.find((i) => i.id === id);
  if (!found || p.coins < found.price || p.habitatOwned.includes(id)) return p;
  return {
    ...p,
    coins: p.coins - found.price,
    habitatOwned: [...p.habitatOwned, id],
  };
}

/** Puts an owned item on its spot, in place of what is there. */
export function placeHabitatItem(p: Profile, id: string): Profile {
  const found = findHabitatItem(id);
  if (!found || !p.habitatOwned.includes(id)) return p;
  if (p.habitat[found.spot] === id) return p;
  return { ...p, habitat: { ...p.habitat, [found.spot]: id } };
}

/** Back to the plain default; the item stays owned. */
export function clearHabitatSpot(p: Profile, spot: HabitatSpot): Profile {
  if (!p.habitat[spot]) return p;
  return { ...p, habitat: { ...p.habitat, [spot]: null } };
}

/** A habitat from a save file: only owned items, each on its own spot. */
export function cleanHabitat(
  raw: Readonly<Record<string, unknown>>,
  owned: readonly string[],
): Habitat {
  const habitat = emptyHabitat();
  for (const spot of HABITAT_SPOTS) {
    const id = raw[spot];
    if (typeof id !== "string" || !owned.includes(id)) continue;
    if (findHabitatItem(id)?.spot === spot) habitat[spot] = id;
  }
  return habitat;
}
