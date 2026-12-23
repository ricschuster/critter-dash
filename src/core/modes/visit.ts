/** The race of the day: its track, and the visitor among the rivals. */
import { calmSeconds, heldBack } from "../challenger";
import { CUP_KITS, CUPS, RIVAL_SPREAD, rivalGadget } from "../cups";
import { createRng, hashSeed } from "../rng";
import type { Critter, RuleId, Track } from "../types";
import { type Guest, guestCritter } from "../visitor";
import type { Rival } from "./rivals";
import { keptStats } from "./stats";
import { wildTrack } from "./wild";

/** The guest's average skill against that of the other rivals. */
const GUEST_SPREAD = RIVAL_SPREAD[0] as number;
/** The guest's place among the rivals: the lane beside the player. */
export const GUEST_AT = 2;

/** In the worlds the player has reached, another one each day. */
export function visitTrack(
  day: number,
  cupIndex: number,
): { track: Track; rule?: RuleId } {
  const worlds = CUPS.slice(0, cupIndex + 1);
  const at = ((day % worlds.length) + worlds.length) % worlds.length;
  const made = wildTrack(day, cupIndex, worlds[at]?.theme);
  return { ...made, track: { ...made.track, id: `visit-${day}` } };
}

/**
 * The guest beside the player, and on paper the fastest of the rivals: whoever
 * would be faster is slowed down a little. `average` is the skill of a middling
 * rival. `planRace` keeps the guest in front when the field is brought up.
 */
export function withGuest(
  day: number,
  guest: Guest,
  others: readonly Rival[],
  average: number,
  mine: Critter,
  cupIndex: number,
  { track, rule }: { track: Track; rule?: RuleId },
): Rival[] {
  const ceiling = track.cupCeiling;
  const look = guestCritter(guest, mine);
  const share = (average * GUEST_SPREAD) / ceiling;
  const stats = keptStats({ ...look, stats: mine.stats }, share, ceiling);
  const kit = CUP_KITS[cupIndex] as (typeof CUP_KITS)[number];
  const rng = createRng(hashSeed(day, cupIndex, "guest-gadget"));
  const [tier, level] = kit[
    Math.floor(rng.next() * kit.length)
  ] as (typeof kit)[number];
  const gadget = rivalGadget(track, tier, level, false, 0, []);
  const visitor: Rival = { critter: { ...look, stats }, gadget };
  const best = calmSeconds(visitor, track, rule);
  const behind = others.map((r) => heldBack(r, best, track, rule));
  return [...behind.slice(0, GUEST_AT), visitor, ...behind.slice(GUEST_AT)];
}
