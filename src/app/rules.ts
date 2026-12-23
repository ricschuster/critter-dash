/** How the special race rules are shown (docs/design/06_prototype.md, "Cups"). */
import type { RuleId, Terrain } from "../core/types";
import type { IconName } from "../ui/kit/icons";

export interface RuleCard {
  name: string;
  effect: string;
  /** The terrain it changes; null shows `icon`. */
  terrain: Terrain | null;
  icon?: IconName;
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
    icon: "gadgets",
    good: true,
  },
  turbo: {
    name: "Turbo",
    effect: "Everyone is faster",
    terrain: null,
    icon: "bolt",
    good: true,
  },
  mud: { name: "Mud", effect: "Slower running", terrain: "run", good: false },
};
