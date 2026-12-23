/** Names for a new critter, so that nobody has to type one. */
import type { Rng } from "./rng";

/** Kind and a little silly; none is the name of a rival or of a species. */
export const CRITTER_NAMES: readonly string[] = [
  "Biscuit",
  "Pickle",
  "Noodle",
  "Waffles",
  "Turbo Toes",
  "Captain Fluff",
  "Jellybean",
  "Zoomer",
  "Peanut",
  "Sir Wiggles",
  "Pompom",
  "Tumble",
  "Mango",
  "Button",
  "Bumble",
  "Crumpet",
  "Fizz",
  "Boots",
  "Lady Zoom",
  "Doodle",
  "Pancake",
  "Snuggles",
  "Rocket",
  "Muffin",
  "Whiskers",
  "Bingo",
  "Mochi",
  "Tater Tot",
  "Bubbles",
  "Dash Dot",
  "Pudding",
  "Giggles",
  "Zigzag",
  "Major Munch",
  "Sprout",
  "Cookie",
  "Twinkle",
  "Paws McFast",
  "Dumpling",
  "Hopscotch",
];

/** One from the list that is not in `taken`; any at all once they all are. */
export function randomName(rng: Rng, taken: readonly string[] = []): string {
  const free = CRITTER_NAMES.filter((n) => !taken.includes(n));
  const from = free.length > 0 ? free : CRITTER_NAMES;
  return from[Math.floor(rng.next() * from.length)] as string;
}
