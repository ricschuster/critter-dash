/** Tracks made from a seed, for Wild Race and Family Race. */
import { CUPS, type Cup } from "../cups";
import { createRng, hashSeed, type Rng } from "../rng";
import { sectionType } from "../sections";
import { trackRefSeconds, validateTrack } from "../tracks";
import type { RuleId, Terrain, ThemeId, Track, TrackSection } from "../types";
import { pick } from "./rivals";

/** Chance of a special rule, from the second cup as in the cups. */
export const WILD_RULE_CHANCE = 0.35;
const MIN_SECTIONS = 6;
const MAX_SECTIONS = 9;
const MIN_SECONDS = 28;
const MIN_TERRAINS = 3;
/**
 * Seconds of glide that a second of climbing before it allows, so the path
 * stays above the start ground (see the glide in src/view/trackPath.ts).
 */
export const GLIDE_PER_CLIMB = 1.25;

const FIRST_WORDS: Record<ThemeId, readonly string[]> = {
  meadow: ["Buttercup", "Bumblebee", "Dewdrop", "Ladybird", "Poppy", "Cricket"],
  beach: ["Seafoam", "Hermit Crab", "Driftwood", "Sunhat", "Seagull", "Jelly"],
  autumn: ["Toadstool", "Chestnut", "Rustle", "Woolly", "Bonfire", "Puddle"],
  canyon: ["Lizard", "Boulder", "Sundown", "Tumbleweed", "Copper", "Gecko"],
  snow: ["Snowball", "Mitten", "Frostbite", "Cocoa", "Penguin", "Jingle"],
  night: ["Lantern", "Owl Hoot", "Pyjama", "Twinkle", "Firefly", "Dreamy"],
};
const LAST_WORDS: Record<Terrain, readonly string[]> = {
  run: ["Dash", "Scamper", "Gallop", "Romp", "Zigzag"],
  swim: ["Splash", "Paddle", "Dip", "Ripple", "Float"],
  climb: ["Scramble", "Clamber", "Ladder", "Heights", "Hoist"],
  fly: ["Swoop", "Flutter", "Whoosh", "Breeze", "Loop"],
};
/** The rules that are drawn; `turbo` belongs to an event. */
type DrawnRule = Exclude<RuleId, "turbo">;
const RULE_NEEDS: Record<DrawnRule, Terrain | null> = {
  rain: "swim",
  tailwind: "fly",
  mud: "run",
  "gadget-fest": null,
};
/** A rule should matter: a good part of the race is on its terrain. */
export function ruleFits(rule: RuleId, track: Track): boolean {
  const need = rule === "turbo" ? null : RULE_NEEDS[rule];
  if (!need) return true;
  return terrainSeconds(track.sections)[need] >= 0.2 * trackRefSeconds(track);
}

/** Used if no random layout fits, which no seed tried so far has needed. */
const SPARE_LAYOUT: readonly TrackSection[] = [
  { kind: "run", refSeconds: 5 },
  { kind: "swim", refSeconds: 6 },
  { kind: "climb", refSeconds: 5 },
  { kind: "run", refSeconds: 3 },
  { kind: "glide", refSeconds: 5 },
  { kind: "swim", refSeconds: 6 },
];

export function terrainSeconds(
  sections: readonly TrackSection[],
): Record<Terrain, number> {
  const sum = { run: 0, swim: 0, climb: 0, fly: 0 };
  for (const s of sections) sum[sectionType(s.kind).terrain] += s.refSeconds;
  return sum;
}

const between = (rng: Rng, low: number, high: number): number =>
  low + Math.floor(rng.next() * (high - low + 1));

/** Runs, swims, climbs and whole flights (climb, run-up, glide) in a row. */
function randomLayout(rng: Rng): TrackSection[] {
  const out: TrackSection[] = [];
  let total = 0;
  const add = (kind: TrackSection["kind"], refSeconds: number) => {
    out.push({ kind, refSeconds });
    total += refSeconds;
  };
  while (total < MIN_SECONDS) {
    const last = out.at(-1)?.kind;
    const block = pick(
      rng,
      (["run", "swim", "climb", "flight"] as const).filter(
        (b) => b !== last && !(b === "flight" && last === "climb"),
      ),
    );
    if (block !== "flight") {
      add(block, between(rng, 3, 7));
      continue;
    }
    const climb = between(rng, 3, 5);
    add("climb", climb);
    add("run", between(rng, 2, 3));
    add("glide", between(rng, 2, Math.floor(climb * GLIDE_PER_CLIMB)));
  }
  return out;
}

const fits = (track: Track): boolean => {
  const { length } = track.sections;
  const seconds = Object.values(terrainSeconds(track.sections));
  return (
    length >= MIN_SECTIONS &&
    length <= MAX_SECTIONS &&
    seconds.filter((s) => s > 0).length >= MIN_TERRAINS &&
    validateTrack(track).length === 0
  );
};

/**
 * The same seed and cup always give the same track. With a world given it is
 * there, and has a special rule.
 */
export function wildTrack(
  seed: number,
  cupIndex: number,
  world?: ThemeId,
): { track: Track; rule?: RuleId } {
  const rng = createRng(hashSeed(seed, cupIndex, "wild-track"));
  const drawn = pick(rng, CUPS.slice(0, cupIndex + 1)).theme;
  const theme = world ?? drawn;
  const track: Track = {
    id: `wild-${seed}`,
    name: "Wild",
    cupCeiling: (CUPS[cupIndex] as Cup).ceiling,
    theme,
    sections: randomLayout(rng),
  };
  for (let i = 0; i < 200 && !fits(track); i++)
    track.sections = randomLayout(rng);
  if (!fits(track)) track.sections = SPARE_LAYOUT.map((s) => ({ ...s }));

  const seconds = terrainSeconds(track.sections);
  const main = (Object.keys(seconds) as Terrain[]).reduce((a, b) =>
    seconds[b] > seconds[a] ? b : a,
  );
  track.name = `${pick(rng, FIRST_WORDS[theme])} ${pick(rng, LAST_WORDS[main])}`;
  const ruled = rng.next() < WILD_RULE_CHANCE || world !== undefined;
  if (cupIndex === 0 || !ruled) return { track };
  const rules = (Object.keys(RULE_NEEDS) as DrawnRule[]).filter((r) =>
    ruleFits(r, track),
  );
  return { track, rule: pick(rng, rules) };
}
