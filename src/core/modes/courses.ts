/** The fixed tracks: 24 trail races and five relays. */
import { CUPS, type Cup, parseLayout } from "../cups";
import type { Terrain, Track } from "../types";

type Spec = readonly [id: string, name: string, layout: string];

/* At least 60% of a trail is its own terrain; 45% for fly, whose glides need a
 * climb and a run-up each. */
const TRAIL_SPECS: Record<Terrain, readonly Spec[]> = {
  run: [
    [
      "thistle-sprint",
      "Thistle Sprint",
      "run 7, swim 3, run 6, climb 3, run 6, swim 2, run 3",
    ],
    ["flip-flop-dash", "Flip-Flop Dash", "run 5, swim 5, run 8, swim 4, run 8"],
    [
      "crunchy-leaf-lane",
      "Crunchy Leaf Lane",
      "run 6, climb 4, run 5, glide 3, run 7, climb 2, run 3",
    ],
    [
      "roadrunner-road",
      "Roadrunner Road",
      "run 9, climb 5, run 4, glide 3, run 9",
    ],
    [
      "snowshoe-scamper",
      "Snowshoe Scamper",
      "run 5, swim 4, run 7, climb 5, run 4, glide 2, run 4",
    ],
    [
      "firefly-mile",
      "Firefly Mile",
      "run 6, climb 3, run 8, swim 5, run 6, climb 2, run 2",
    ],
  ],
  swim: [
    [
      "tadpole-turn",
      "Tadpole Turn",
      "swim 6, run 4, swim 7, climb 3, swim 6, run 3",
    ],
    [
      "starfish-strait",
      "Starfish Strait",
      "run 3, swim 8, climb 4, swim 7, run 3, swim 5",
    ],
    [
      "acorn-canal",
      "Acorn Canal",
      "swim 7, climb 4, run 2, glide 3, swim 8, run 2, swim 5",
    ],
    [
      "copper-creek",
      "Copper Creek",
      "run 2, swim 9, climb 5, swim 6, run 4, swim 5",
    ],
    [
      "penguin-plunge",
      "Penguin Plunge",
      "swim 5, climb 4, run 2, glide 4, swim 9, run 2, swim 6",
    ],
    [
      "moonlit-lagoon",
      "Moonlit Lagoon",
      "swim 8, run 4, swim 6, climb 5, swim 6, run 2",
    ],
  ],
  climb: [
    [
      "beanstalk-bluff",
      "Beanstalk Bluff",
      "run 3, climb 7, swim 3, climb 6, run 3, climb 6, run 2",
    ],
    [
      "crab-cliff",
      "Crab Cliff",
      "swim 4, climb 7, run 2, climb 6, swim 4, climb 7",
    ],
    [
      "squirrel-steps",
      "Squirrel Steps",
      "climb 7, run 3, glide 3, climb 6, run 4, climb 6",
    ],
    [
      "red-ladder",
      "Red Ladder",
      "run 4, climb 8, run 2, glide 4, climb 7, run 2, climb 4",
    ],
    [
      "icicle-wall",
      "Icicle Wall",
      "climb 6, swim 3, climb 7, run 3, climb 6, run 2, glide 3",
    ],
    [
      "starry-stair",
      "Starry Stair",
      "run 2, climb 9, swim 4, climb 6, run 2, glide 3, climb 5",
    ],
  ],
  fly: [
    [
      "dandelion-drift",
      "Dandelion Drift",
      "climb 4, run 2, glide 5, climb 4, run 1, glide 5, climb 4, run 1, glide 5",
    ],
    [
      "seagull-swoop",
      "Seagull Swoop",
      "climb 5, run 2, glide 6, climb 4, run 1, glide 5, climb 3, run 2, glide 3",
    ],
    [
      "falling-leaf",
      "Falling Leaf",
      "climb 4, run 2, glide 5, climb 5, run 2, glide 6, climb 3, run 1, glide 3",
    ],
    [
      "eagle-ledge",
      "Eagle Ledge",
      "climb 6, run 2, glide 7, climb 4, run 2, glide 5, climb 2, run 1, glide 2",
    ],
    [
      "snowflake-float",
      "Snowflake Float",
      "climb 3, run 2, glide 3, climb 4, run 1, glide 5, climb 5, run 2, glide 6",
    ],
    [
      "comet-coast",
      "Comet Coast",
      "climb 5, run 2, glide 6, climb 5, run 1, glide 6, climb 3, run 1, glide 3",
    ],
  ],
};

/* The four terrains get 7 or 8 seconds each. */
const RELAY_SPECS: readonly Spec[] = [
  [
    "baton-bay",
    "Baton Bay",
    "run 3, swim 4, climb 4, run 2, glide 4, swim 4, climb 3, run 2, glide 3",
  ],
  [
    "four-leaf-relay",
    "Four Leaf Relay",
    "swim 4, run 3, climb 5, run 2, glide 4, swim 4, climb 3, run 2, glide 3",
  ],
  [
    "high-five-canyon",
    "High Five Canyon",
    "climb 4, run 2, glide 4, run 3, swim 7, climb 4, run 2, glide 4",
  ],
  [
    "frosty-foursome",
    "Frosty Foursome",
    "run 3, climb 5, run 2, glide 5, swim 8, climb 3, run 2, glide 3",
  ],
  [
    "moonlight-handover",
    "Moonlight Handover",
    "swim 4, climb 5, run 3, glide 5, swim 4, climb 3, run 4, glide 3",
  ],
];

function build([id, name, layout]: Spec, cupIndex: number): Track {
  const { ceiling, theme } = CUPS[cupIndex] as Cup;
  return {
    id,
    name,
    cupCeiling: ceiling,
    theme,
    sections: parseLayout(layout),
  };
}

const trail = (t: Terrain): Track[] =>
  TRAIL_SPECS[t].map((s, step) => build(s, step));

/** Race n of a trail belongs to cup n. */
export const TRAIL_TRACKS: Record<Terrain, readonly Track[]> = {
  run: trail("run"),
  swim: trail("swim"),
  climb: trail("climb"),
  fly: trail("fly"),
};

/** The first relay belongs to the second cup. */
export const RELAY_TRACKS: readonly Track[] = RELAY_SPECS.map((s, step) =>
  build(s, step + 1),
);
