/** The gadgets and their tiers (docs/design/06_prototype.md, "Gadgets"). */
import type { Gadget, Terrain } from "./types";

export type Tier = Gadget["tier"];

export interface TierInfo {
  /** Level 1 boost of a single-terrain gadget. */
  boost: number;
  uses: number;
  secondsPerUse: number;
  chargeSeconds: number;
  topLevel: number;
  /** Coins to go up from level n are this times n. */
  costStep: number;
}

export const TIER_INFO: Record<Tier, TierInfo> = {
  sprout: {
    boost: 0.2,
    uses: 3,
    secondsPerUse: 3,
    chargeSeconds: 0,
    topLevel: 4,
    costStep: 40,
  },
  splash: {
    boost: 0.28,
    uses: 2,
    secondsPerUse: 4,
    chargeSeconds: 0,
    topLevel: 6,
    costStep: 60,
  },
  sparkle: {
    boost: 0.36,
    uses: 2,
    secondsPerUse: 4.5,
    chargeSeconds: 3,
    topLevel: 8,
    costStep: 80,
  },
  sunburst: {
    boost: 0.45,
    uses: 1,
    secondsPerUse: 9,
    chargeSeconds: 4,
    topLevel: 10,
    costStep: 100,
  },
};

/** Cup index (from 0) from which a tier enters boxes and the shop. */
export const tierOpenFrom: Record<Tier, number> = {
  sprout: 0,
  splash: 0,
  sparkle: 1,
  sunburst: 3,
};

/** Multi-terrain gadgets have this share of their tier's boost. */
export const MULTI_BOOST = 0.7;
/** Boost added by each level above 1. */
export const LEVEL_BOOST = 0.02;

const round = (x: number) => Math.round(x * 1000) / 1000;

const gadget = (
  id: string,
  name: string,
  tier: Tier,
  terrains: Terrain[],
  tuned: Partial<Pick<Gadget, "boost" | "chargeSeconds">> = {},
): Gadget => {
  const t = TIER_INFO[tier];
  return {
    id,
    name,
    tier,
    terrains,
    boost: round(t.boost * (terrains.length > 1 ? MULTI_BOOST : 1)),
    uses: t.uses,
    secondsPerUse: t.secondsPerUse,
    chargeSeconds: t.chargeSeconds,
    ...tuned,
  };
};

export const PUFF_FLOATIES: Gadget = gadget(
  "puff-floaties",
  "Puff Floaties",
  "sprout",
  ["swim"],
);

/** All gadgets at level 1, by tier. */
export const GADGETS: readonly Gadget[] = [
  PUFF_FLOATIES,
  gadget("acorn-skates", "Acorn Skates", "sprout", ["run"]),
  gadget("sticky-mitts", "Sticky Mitts", "sprout", ["climb"]),
  gadget("leaf-kite", "Leaf Kite", "sprout", ["fly"], { boost: 0.22 }),
  // Seven in a tier are close; these steps give each at least three cup tracks.
  gadget("bubble-snorkel", "Bubble Snorkel", "splash", ["swim"], {
    boost: 0.275,
  }),
  gadget("snail-turbo", "Snail Turbo", "splash", ["run"]),
  gadget("frog-springs", "Frog Springs", "splash", ["run", "climb"]),
  // Fly sections are short, so the two air gadgets need help to be picked.
  gadget("dandelion-puff", "Dandelion Puff", "splash", ["climb", "fly"], {
    boost: 0.267,
  }),
  gadget("banana-slide", "Banana Slide", "splash", ["run", "swim"], {
    boost: 0.208,
  }),
  gadget("paper-plane", "Paper Plane", "splash", ["fly"], { boost: 0.305 }),
  gadget("yoyo-rope", "Yo-Yo Rope", "splash", ["climb"], {
    boost: 0.267,
    chargeSeconds: 3,
  }),
  gadget("gecko-gloves", "Gecko Gloves", "sparkle", ["climb"]),
  gadget("beetle-wings", "Beetle Wings", "sparkle", ["fly"], {
    boost: 0.4,
    chargeSeconds: 0,
  }),
  gadget("firefly-boots", "Firefly Boots", "sparkle", ["run"], {
    boost: 0.385,
  }),
  gadget("duck-boat", "Duck Boat", "sparkle", ["swim", "run"]),
  gadget("jelly-jet", "Jelly Jet", "sparkle", ["swim"], {
    boost: 0.335,
    chargeSeconds: 0,
  }),
  gadget("pogo-mushroom", "Pogo Mushroom", "sparkle", ["climb", "run"]),
  gadget("bee-balloon", "Bee Balloon", "sparkle", ["fly", "climb"], {
    boost: 0.297,
  }),
  gadget("cloud-whale", "Cloud Whale", "sunburst", ["swim", "climb"]),
  gadget("comet-carrot", "Comet Carrot", "sunburst", ["run", "fly"]),
  gadget("teapot-rocket", "Teapot Rocket", "sunburst", ["run", "climb"]),
  gadget("moon-bubble", "Moon Bubble", "sunburst", ["swim", "fly"], {
    boost: 0.325,
  }),
  gadget("disco-wheels", "Disco Wheels", "sunburst", ["run", "swim"]),
];

export function findGadget(id: string): Gadget | undefined {
  return GADGETS.find((g) => g.id === id);
}

/** The gadget with its boost at a level, clamped to 1 to the tier's top level. */
export function gadgetAtLevel(id: string, level: number): Gadget {
  const base = findGadget(id);
  if (!base) throw new Error(`Unknown gadget ${id}`);
  const top = TIER_INFO[base.tier].topLevel;
  const n = Math.min(Math.max(Math.floor(level), 1), top);
  return { ...base, boost: round(base.boost + LEVEL_BOOST * (n - 1)) };
}

/** The level a gadget from gadgetAtLevel was made for. */
export function levelOfGadget(g: Gadget): number {
  const base = findGadget(g.id)?.boost ?? g.boost;
  return 1 + Math.round((g.boost - base) / LEVEL_BOOST);
}

/** Coins to go from a level to the next. */
export function levelCost(tier: Tier, level: number): number {
  return TIER_INFO[tier].costStep * level;
}

const TIERS = Object.keys(TIER_INFO);
const TERRAIN_NAMES = ["run", "swim", "climb", "fly"];

/** Returns a list of problems; empty means valid. */
export function validateGadget(g: Gadget): string[] {
  const errors: string[] = [];
  if (!g.id) errors.push("id is empty");
  if (!g.name.trim()) errors.push("name is empty");
  if (!TIERS.includes(g.tier)) errors.push(`unknown tier "${g.tier}"`);
  if (g.terrains.length === 0) errors.push("needs at least one terrain");
  for (const t of g.terrains) {
    if (!TERRAIN_NAMES.includes(t)) errors.push(`unknown terrain "${t}"`);
  }
  if (!(g.boost > 0)) errors.push("boost must be above 0");
  if (!Number.isInteger(g.uses) || g.uses < 1)
    errors.push("uses must be an integer of 1 or more");
  if (!(g.secondsPerUse > 0)) errors.push("secondsPerUse must be above 0");
  if (!(g.chargeSeconds >= 0)) errors.push("chargeSeconds must be 0 or more");
  return errors;
}
