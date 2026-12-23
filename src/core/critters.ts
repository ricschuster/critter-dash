import type { Critter, Quirk, Species, Terrain } from "./types";

export const TERRAINS: readonly Terrain[] = ["run", "swim", "climb", "fly"];

const quirk = (
  id: string,
  name: string,
  terrain: Terrain,
  helpful: boolean,
): Quirk => ({ id, name, terrain, helpful });

/**
 * The species: eight from the prototype (docs/design/06_prototype.md) and two
 * won outside the cups (docs/design/07_beta.md, "New friends"), four won
 * with stickers and stars (docs/design/10_release_quality.md, section E), and
 * the friends of docs/design/11_playtest_wishes.md, section D. Rivals only come
 * from species in the cups, so all but the first eight never race against the
 * player as made-up rivals (`RIVAL_SPECIES`).
 */
export const SPECIES: readonly Species[] = [
  {
    id: "beaver",
    name: "Bodo",
    colour: "#8b5a2b",
    strong: "swim",
    second: "run",
    weak: "climb",
    quirks: [
      quirk("log-ride", "Log ride", "swim", true),
      quirk("snack-stop", "Snack stop", "run", false),
    ],
  },
  {
    id: "fox",
    name: "Finn",
    colour: "#e8661c",
    strong: "run",
    second: "climb",
    weak: "swim",
    quirks: [
      quirk("pounce", "Pounce", "run", true),
      quirk("sniff", "Sniffing about", "run", false),
    ],
  },
  {
    id: "flying-squirrel",
    name: "Sky",
    colour: "#6c8ebf",
    strong: "fly",
    second: "climb",
    weak: "swim",
    quirks: [
      quirk("long-glide", "Long glide", "fly", true),
      quirk("wobble-landing", "Wobbly landing", "fly", false),
    ],
  },
  {
    id: "otter",
    name: "Ollie",
    colour: "#7a5646",
    strong: "swim",
    second: "climb",
    weak: "fly",
    quirks: [
      quirk("belly-slide", "Belly slide", "swim", true),
      quirk("shell-juggle", "Shell juggle", "swim", false),
    ],
  },
  {
    id: "hare",
    name: "Hattie",
    colour: "#c9a06a",
    strong: "run",
    second: "fly",
    weak: "climb",
    quirks: [
      quirk("zoomies", "Zoomies", "run", true),
      quirk("ear-tangle", "Ear tangle", "run", false),
    ],
  },
  {
    id: "goat",
    name: "Gus",
    colour: "#d9d2c3",
    strong: "climb",
    second: "run",
    weak: "swim",
    quirks: [
      quirk("cliff-hop", "Cliff hop", "climb", true),
      quirk("head-butt", "Head butt", "climb", false),
    ],
  },
  {
    id: "red-panda",
    name: "Ruby",
    colour: "#c4472d",
    strong: "climb",
    second: "fly",
    weak: "run",
    quirks: [
      quirk("tail-swing", "Tail swing", "climb", true),
      quirk("nap", "Quick nap", "climb", false),
    ],
  },
  {
    id: "puffin",
    name: "Pip",
    colour: "#2f3a52",
    strong: "fly",
    second: "swim",
    weak: "climb",
    quirks: [
      quirk("dive-bomb", "Dive bomb", "fly", true),
      quirk("fish-snack", "Fish snack", "swim", false),
    ],
  },
  {
    id: "hedgehog",
    name: "Hazel",
    colour: "#96603f",
    strong: "run",
    second: "swim",
    weak: "fly",
    quirks: [
      quirk("ball-roll", "Ball roll", "run", true),
      quirk("leaf-stuck", "Stuck leaf", "run", false),
    ],
  },
  {
    id: "barn-owl",
    name: "Otto",
    colour: "#dc9c42",
    strong: "fly",
    second: "run",
    weak: "swim",
    quirks: [
      quirk("silent-swoop", "Silent swoop", "fly", true),
      quirk("head-spin", "Head spin", "run", false),
    ],
  },
  {
    id: "turtle",
    name: "Tilda",
    colour: "#46b08a",
    strong: "swim",
    second: "climb",
    weak: "run",
    quirks: [
      quirk("shell-surf", "Shell surf", "swim", true),
      quirk("shell-hide", "Shell hide", "run", false),
    ],
  },
  {
    id: "frog",
    name: "Fred",
    colour: "#7cc63f",
    strong: "run",
    second: "swim",
    weak: "fly",
    quirks: [
      quirk("mega-hop", "Mega hop", "run", true),
      quirk("fly-snack", "Fly snack", "run", false),
    ],
  },
  {
    id: "koala",
    name: "Kiki",
    colour: "#a3a4bd",
    strong: "climb",
    second: "swim",
    weak: "fly",
    quirks: [
      quirk("tree-hug", "Tree hug", "climb", true),
      quirk("leaf-munch", "Leaf munch", "climb", false),
    ],
  },
  {
    id: "bat",
    name: "Bruno",
    colour: "#8a52a8",
    strong: "fly",
    second: "climb",
    weak: "run",
    quirks: [
      quirk("echo-dash", "Echo dash", "fly", true),
      quirk("upside-down", "Upside down", "climb", false),
    ],
  },
  {
    id: "pig",
    name: "Paula",
    colour: "#f7a1b8",
    strong: "run",
    second: "swim",
    weak: "climb",
    quirks: [
      quirk("mud-slide", "Mud slide", "run", true),
      quirk("truffle-hunt", "Truffle hunt", "run", false),
    ],
  },
  {
    id: "cougar",
    name: "Cora",
    colour: "#e2aa6c",
    strong: "climb",
    second: "run",
    weak: "swim",
    quirks: [
      quirk("giant-leap", "Giant leap", "climb", true),
      quirk("yarn-ball", "Yarn ball", "run", false),
    ],
  },
  {
    id: "lion",
    name: "Leo",
    colour: "#f2b23e",
    strong: "run",
    second: "climb",
    weak: "fly",
    quirks: [
      quirk("mighty-roar", "Mighty roar", "run", true),
      quirk("mane-check", "Mane check", "run", false),
    ],
  },
  {
    id: "penguin",
    name: "Pablo",
    colour: "#25262d",
    strong: "swim",
    second: "run",
    weak: "fly",
    quirks: [
      quirk("torpedo", "Torpedo", "swim", true),
      quirk("waddle", "Waddle", "run", false),
    ],
  },
  {
    id: "monkey",
    name: "Momo",
    colour: "#9a5a38",
    strong: "climb",
    second: "run",
    weak: "swim",
    quirks: [
      quirk("vine-swing", "Vine swing", "climb", true),
      quirk("banana-break", "Banana break", "climb", false),
    ],
  },
  {
    id: "seal",
    name: "Selma",
    colour: "#a4c0d8",
    strong: "swim",
    second: "fly",
    weak: "climb",
    quirks: [
      quirk("wave-hop", "Wave hop", "swim", true),
      quirk("ball-trick", "Ball trick", "swim", false),
    ],
  },
  {
    id: "octopus",
    name: "Olga",
    colour: "#ff7a62",
    strong: "swim",
    second: "climb",
    weak: "fly",
    quirks: [
      quirk("ink-jet", "Ink jet", "swim", true),
      quirk("eight-high-fives", "Eight high fives", "climb", false),
    ],
  },
  // The friends of the festivals stand last; they are no guests either.
  {
    id: "reindeer",
    name: "Rune",
    colour: "#a8714a",
    strong: "fly",
    second: "run",
    weak: "climb",
    quirks: [
      quirk("sky-trot", "Sky trot", "fly", true),
      quirk("tangled-lights", "Tangled lights", "run", false),
    ],
  },
  {
    id: "easter-bunny",
    name: "Flops",
    colour: "#fbf1e4",
    strong: "run",
    second: "climb",
    weak: "swim",
    quirks: [
      quirk("egg-roll", "Egg roll", "run", true),
      quirk("hides-an-egg", "Hides an egg", "run", false),
    ],
  },
  {
    id: "spider",
    name: "Wilma",
    colour: "#a884dc",
    strong: "climb",
    second: "fly",
    weak: "run",
    quirks: [
      quirk("web-zip", "Web zip", "climb", true),
      quirk("sock-trouble", "Sock trouble", "run", false),
    ],
  },
];

/** Species a new player owns. */
export const STARTER_SPECIES: readonly string[] = [
  "beaver",
  "fox",
  "flying-squirrel",
];

/** Starting skills: strong 7, second 6, neutral 5, weak 4. */
export function startingStats(species: Species): Record<Terrain, number> {
  const stats = { run: 5, swim: 5, climb: 5, fly: 5 };
  stats[species.strong] = 7;
  stats[species.second] = 6;
  stats[species.weak] = 4;
  return stats;
}

export function findSpecies(id: string): Species | undefined {
  return SPECIES.find((s) => s.id === id);
}

/** Speed multiplier from leanings: strong 1.08, second 1.03, weak 0.92, else 1. */
export function leaningFactor(species: Species, terrain: Terrain): number {
  if (terrain === species.strong) return 1.08;
  if (terrain === species.second) return 1.03;
  if (terrain === species.weak) return 0.92;
  return 1;
}

const critter = (
  id: string,
  name: string,
  speciesId: string,
  colour: string,
  [run, swim, climb, fly]: readonly [number, number, number, number],
): Critter => ({
  id,
  name,
  speciesId,
  colour,
  stats: { run, swim, climb, fly },
});

/** The six M1 racers (docs/design/04_race_slice.md, "Critters in M1"). Placeholders. */
export const M1_CRITTERS: readonly Critter[] = [
  critter("bodo", "Bodo", "beaver", "#8b5a2b", [16, 18, 10, 12]),
  critter("bea", "Bea", "beaver", "#d2a679", [10, 12, 6, 8]),
  critter("finn", "Finn", "fox", "#e8661c", [18, 8, 14, 10]),
  critter("fay", "Fay", "fox", "#f2b134", [12, 6, 10, 6]),
  critter("sky", "Sky", "flying-squirrel", "#6c8ebf", [12, 8, 14, 18]),
  critter("sol", "Sol", "flying-squirrel", "#b8a1d9", [8, 4, 8, 12]),
];

export function power(c: Critter): number {
  return TERRAINS.reduce((sum, t) => sum + c.stats[t], 0);
}

/** Returns a list of problems; empty means valid. */
export function validateCritter(c: Critter): string[] {
  const errors: string[] = [];
  if (!c.id) errors.push("id is empty");
  if (!c.name.trim()) errors.push("name is empty");
  if (!findSpecies(c.speciesId))
    errors.push(`unknown species "${c.speciesId}"`);
  if (!/^#[0-9a-fA-F]{6}$/.test(c.colour))
    errors.push(`colour "${c.colour}" is not #rrggbb`);
  for (const t of TERRAINS) {
    const v = c.stats[t];
    if (!Number.isInteger(v) || v < 0 || v > 100)
      errors.push(`stat ${t} must be an integer 0 to 100`);
  }
  return errors;
}
