/**
 * The Star Cups (docs/design/10_release_quality.md, "Long-term goals"): the six
 * cups again after the golden acorn, all at ceiling 100, on 30 longer tracks of
 * their own, with a special rule in every race and the same rivals, much stronger.
 */
import {
  CUPS,
  type Cup,
  type CupRace,
  parseLayout,
  RIVAL_SPREAD,
  rivalGadget,
} from "../cups";
import type { Tier } from "../gadgets";
import type { Gadget, RuleId, Track } from "../types";
import { keptStats } from "./stats";

export const STAR_CEILING = 100;

type StarSpec = readonly [name: string, rule: RuleId, layout: string];

/*
 * Five tracks a cup, longer than the cups' own and with more changes of terrain:
 * two mixed ones, two or three that lean to one terrain, and an even final. Each
 * rule works on a terrain of its track. As in the cups a glide needs height.
 */
const SPECS: readonly (readonly StarSpec[])[] = [
  // meadow
  [
    [
      "Buttercup Bounce",
      "tailwind",
      "run 3, climb 4, run 2, glide 4, swim 5, climb 4, run 2, glide 4, swim 5, run 4",
    ],
    [
      "Puddle Party",
      "rain",
      "run 3, swim 4, run 3, swim 5, climb 4, run 2, glide 3, swim 5, run 3, swim 5",
    ],
    [
      "Molehill Marathon",
      "mud",
      "run 5, climb 2, run 4, climb 2, run 4, climb 3, run 4, glide 4, run 4, climb 3, run 3",
    ],
    [
      "Beehive Heights",
      "gadget-fest",
      "climb 6, run 2, glide 3, climb 7, run 3, climb 5, run 2, glide 4, swim 4, run 2",
    ],
    [
      "Rainbow's End",
      "rain",
      "run 3, swim 5, climb 5, run 2, glide 4, swim 5, climb 4, run 3, glide 4, run 3",
    ],
  ],
  // beach
  [
    [
      "Sandcastle Steps",
      "mud",
      "run 4, climb 3, run 2, climb 4, run 2, glide 4, swim 5, run 4, climb 4, run 2, glide 3",
    ],
    [
      "Dolphin Dive",
      "gadget-fest",
      "swim 6, climb 4, run 2, glide 3, swim 7, climb 3, swim 6, run 2, glide 2, swim 4",
    ],
    [
      "Palm Tree Plunge",
      "tailwind",
      "climb 5, run 2, glide 5, climb 4, run 2, glide 5, swim 4, climb 4, run 2, glide 5",
    ],
    [
      "Beach Ball Boulevard",
      "mud",
      "run 7, swim 3, run 6, climb 3, run 5, glide 2, run 6, swim 3, run 4",
    ],
    [
      "Treasure Tide",
      "rain",
      "swim 5, run 3, climb 5, run 2, glide 4, swim 5, climb 4, run 2, glide 3, swim 4",
    ],
  ],
  // autumn
  [
    [
      "Toadstool Twist",
      "gadget-fest",
      "run 3, climb 4, run 2, glide 3, run 3, swim 5, climb 4, run 2, glide 4, swim 4, run 3",
    ],
    [
      "Leaf Pile Leap",
      "mud",
      "run 5, climb 4, run 2, glide 4, run 5, climb 4, run 2, glide 4, run 5, swim 3",
    ],
    [
      "Misty Mill Pond",
      "rain",
      "swim 6, run 2, swim 5, climb 4, swim 6, run 3, glide 3, swim 5, run 3",
    ],
    [
      "Owl's Lookout",
      "tailwind",
      "climb 6, run 2, climb 5, run 2, glide 5, climb 6, run 2, glide 5, climb 4, run 2",
    ],
    [
      "Harvest Moon",
      "mud",
      "run 4, swim 5, climb 5, run 3, glide 4, run 3, swim 4, climb 4, run 2, glide 3, run 2",
    ],
  ],
  // canyon
  [
    [
      "Geyser Gulch",
      "rain",
      "run 3, swim 4, climb 4, swim 4, climb 4, run 2, glide 5, swim 5, run 4, climb 3",
    ],
    [
      "Tumbleweed Trail",
      "mud",
      "run 6, climb 3, run 5, climb 3, run 4, glide 4, run 5, swim 4, run 4",
    ],
    [
      "Condor Canyon",
      "tailwind",
      "climb 6, run 2, glide 6, run 2, climb 5, run 2, glide 5, climb 4, run 2, glide 4",
    ],
    [
      "Giant Stairs",
      "gadget-fest",
      "run 2, climb 5, run 2, climb 5, swim 4, climb 6, run 2, glide 5, climb 5, run 3",
    ],
    [
      "Sunset Arches",
      "tailwind",
      "run 3, climb 5, run 2, glide 4, swim 6, run 2, climb 5, run 2, glide 5, swim 4",
    ],
  ],
  // snow
  [
    [
      "Snowball Roll",
      "mud",
      "run 5, swim 3, run 4, climb 4, run 2, glide 4, run 4, swim 4, climb 4, run 4",
    ],
    [
      "Polar Paddle",
      "gadget-fest",
      "swim 5, run 2, swim 6, climb 4, run 2, glide 3, swim 6, climb 3, swim 6, run 2",
    ],
    [
      "Ski Jump Slope",
      "tailwind",
      "climb 7, run 2, glide 6, climb 5, run 2, glide 5, run 3, climb 4, run 2, glide 3",
    ],
    [
      "Iceberg Island",
      "rain",
      "swim 5, climb 5, swim 5, climb 5, run 2, glide 4, swim 5, climb 4, run 3",
    ],
    [
      "Northern Lights",
      "gadget-fest",
      "run 3, climb 5, run 2, glide 4, swim 5, climb 3, swim 4, climb 3, run 2, glide 4, run 3",
    ],
  ],
  // night
  [
    [
      "Lantern Lane",
      "tailwind",
      "run 3, climb 4, run 2, glide 4, run 3, swim 5, climb 5, run 2, glide 5, swim 4",
    ],
    [
      "Moon Pools",
      "rain",
      "swim 6, climb 3, swim 5, climb 3, swim 5, run 3, glide 4, swim 5, run 4",
    ],
    [
      "Rocket Ridge",
      "gadget-fest",
      "climb 8, run 2, glide 4, climb 6, swim 3, climb 6, run 2, glide 4, run 3",
    ],
    [
      "Dream Dust Drive",
      "mud",
      "run 7, climb 3, run 5, glide 2, run 6, swim 4, run 6, climb 3, run 3",
    ],
    [
      "Galaxy Grand Prix",
      "tailwind",
      "run 3, swim 4, climb 5, run 2, glide 5, swim 4, climb 4, run 2, glide 4, run 2, climb 3, run 2",
    ],
  ],
];

/* Tuning (docs/design/10_release_quality.md, "Build notes"). */

/** Rivals' average skill as a share of the ceiling, by cup and race. */
export const STAR_SHARE: readonly (readonly number[])[] = [
  [0.815, 0.8025, 0.775, 0.7825, 0.9375],
  [0.785, 0.8125, 0.8075, 0.795, 0.9525],
  [0.8175, 0.795, 0.8125, 0.77, 0.9575],
  [0.8025, 0.73, 0.735, 0.7675, 0.945],
  [0.785, 0.7175, 0.7625, 0.8275, 0.9475],
  [0.805, 0.8125, 0.7825, 0.8675, 0.9575],
];
/** Rival gadgets: tier and level, one per rival. */
const STAR_KIT: readonly (readonly [Tier, number])[] = [
  ["sunburst", 6],
  ["sunburst", 6],
  ["sparkle", 8],
  ["sunburst", 6],
  ["sparkle", 8],
];

/** "Rainbow's End" is star-rainbows-end. */
const idOf = (name: string): string =>
  `star-${name.toLowerCase().replace(/'/g, "").replaceAll(" ", "-")}`;

/** One race with its rivals at a share of the ceiling. */
export function starRace(
  cupIndex: number,
  raceIndex: number,
  share: number,
): CupRace {
  const cup = CUPS[cupIndex] as Cup;
  const [name, rule, layout] = (SPECS[cupIndex] as readonly StarSpec[])[
    raceIndex
  ] as StarSpec;
  const track: Track = {
    id: idOf(name),
    name,
    cupCeiling: STAR_CEILING,
    theme: cup.theme,
    sections: parseLayout(layout),
  };
  const cast = (cup.races[raceIndex] as CupRace).rivals;
  const n = cast.length;
  const badRival = (raceIndex * 2 + 1) % n;
  const taken: Gadget[] = [];
  const rivals = cast.map(({ critter }, i) => {
    const [tier, level] = STAR_KIT[i] as readonly [Tier, number];
    const spread = RIVAL_SPREAD[(i + raceIndex) % n] as number;
    const stats = keptStats(critter, share * spread, STAR_CEILING);
    const gadget = rivalGadget(track, tier, level, i === badRival, i, taken);
    taken.push(gadget);
    return { critter: { ...critter, stats }, gadget };
  });
  return { track, rule, rivals };
}

export const STAR_CUPS: readonly Cup[] = CUPS.map((cup, i) => ({
  ...cup,
  id: `star-${cup.id}`,
  ceiling: STAR_CEILING,
  prizeSpecies: null,
  races: cup.races.map((_, race) =>
    starRace(i, race, STAR_SHARE[i]?.[race] ?? 0),
  ),
}));
