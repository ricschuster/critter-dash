/** The race of the day: its track, and the visitor among the rivals. */
import { CUP_KITS, CUPS, RIVAL_SPREAD, rivalGadget } from "../cups";
import { createRng, hashSeed } from "../rng";
import { racerFor, SIM_CONFIG, simulateRace } from "../simulation";
import type { Critter, RuleId, Track } from "../types";
import { type Guest, guestCritter } from "../visitor";
import type { Rival } from "./rivals";
import { keptStats, scaleStats } from "./stats";
import { wildTrack } from "./wild";

/** The guest's average skill against that of the other rivals. */
const GUEST_SPREAD = RIVAL_SPREAD[0] as number;
/** The guest's place among the rivals: the lane beside the player. */
const GUEST_AT = 2;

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
 * rival. A rule that speeds up one rival should pick the guest.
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
  const calm = { ...SIM_CONFIG, wobble: 0, quirkChance: 0 };
  const seconds = (r: Rival): number => {
    const input = { track, seed: 1, entries: [{ ...r, lane: 0 }] };
    return racerFor(simulateRace(rule ? { ...input, rule } : input, calm), 0)
      .finishTime;
  };
  const best = seconds(visitor);
  const behind = others.map((r) => {
    let slower = r;
    for (let i = 0; i < 20 && seconds(slower) <= best; i++) {
      const { critter } = slower;
      const total = Object.values(critter.stats).reduce((a, b) => a + b, 0);
      slower = {
        ...slower,
        critter: {
          ...critter,
          stats: scaleStats(critter.stats, total * 0.97 - 1, ceiling),
        },
      };
    }
    return slower;
  });
  return [...behind.slice(0, GUEST_AT), visitor, ...behind.slice(GUEST_AT)];
}
