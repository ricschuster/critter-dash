/** How the special race rules are shown (docs/design/06_prototype.md, "Cups"). */
import type { RuleId, Terrain } from "../core/types";

export interface RuleCard {
  name: string;
  effect: string;
  /** Null when the rule is about gadgets. */
  terrain: Terrain | null;
  good: boolean;
}

export const RULES: Record<RuleId, RuleCard> = {
  rain: {
    name: "Rain",
    effect: "Slower swimming",
    terrain: "swim",
    good: false,
  },
  tailwind: {
    name: "Tailwind",
    effect: "Faster flying",
    terrain: "fly",
    good: true,
  },
  "gadget-fest": {
    name: "Gadget fest",
    effect: "Stronger gadgets",
    terrain: null,
    good: true,
  },
  mud: { name: "Mud", effect: "Slower running", terrain: "run", good: false },
};
