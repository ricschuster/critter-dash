import type { Gadget } from "./types";

export const PUFF_FLOATIES: Gadget = {
  id: "puff-floaties",
  name: "Puff Floaties",
  tier: "sprout",
  terrains: ["swim"],
  boost: 0.2,
  uses: 3,
  distancePerUse: 20,
  chargeDistance: 0,
};

export const GADGETS: readonly Gadget[] = [PUFF_FLOATIES];

const TIERS = ["sprout", "splash", "sparkle", "sunburst"];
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
  if (!(g.distancePerUse > 0)) errors.push("distancePerUse must be above 0");
  if (!(g.chargeDistance >= 0)) errors.push("chargeDistance must be 0 or more");
  return errors;
}
