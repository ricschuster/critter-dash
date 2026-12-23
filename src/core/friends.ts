/**
 * All the friends there are, and how each is won: for the friends page
 * (docs/design/10_release_quality.md, "Collection you love"). Pure.
 */
import { friendProgress } from "./album";
import { SPECIES } from "./critters";
import { CUPS, RACES_PER_CUP } from "./cups";
import { modeOpen, prizeProgress } from "./modes";
import { findOwned, type Profile } from "./profile";

/** What brings a friend; the starters are there from the first day. */
export type FriendSource =
  "start" | "cup" | "trail" | "relay" | "stickers" | "stars";

export interface FriendGoal {
  speciesId: string;
  owned: boolean;
  source: FriendSource;
  /** The cup it is the prize of. */
  cup?: number;
  /** Steps done, never more than `need`; 0 of 0 for a starter. */
  have: number;
  need: number;
  /** The player can work on it today. */
  open: boolean;
}

export function friendGoal(p: Profile, speciesId: string): FriendGoal {
  const owned = findOwned(p, speciesId) !== undefined;
  const goal = (
    source: FriendSource,
    have: number,
    need: number,
    open: boolean,
  ): FriendGoal => ({
    speciesId,
    owned,
    source,
    have: owned ? need : Math.min(have, need),
    need,
    open,
  });
  const cup = CUPS.findIndex((c) => c.prizeSpecies === speciesId);
  if (cup >= 0)
    return {
      ...goal("cup", p.steps[cup] ?? 0, RACES_PER_CUP, cup <= p.cup),
      cup,
    };
  for (const mode of ["trail", "relay"] as const) {
    const prize = prizeProgress(p, mode);
    if (prize.speciesId === speciesId)
      return goal(mode, prize.golds, prize.needed, modeOpen(p, mode, 1).open);
  }
  const reward = friendProgress(p).find((f) => f.speciesId === speciesId);
  if (reward)
    return goal(
      reward.source,
      reward.have,
      reward.count,
      reward.source === "stickers" || modeOpen(p, "star", 1).open,
    );
  return goal("start", 0, 0, true);
}

/** Every friend of the game, in the order of its places on the page. */
export function friendGoals(p: Profile): FriendGoal[] {
  return SPECIES.map((s) => friendGoal(p, s.id));
}

/** The missing friend that is closest: the one to point at. */
export function nextFriend(goals: readonly FriendGoal[]): FriendGoal | null {
  const share = (g: FriendGoal) => (g.need > 0 ? g.have / g.need : 0);
  return goals
    .filter((g) => !g.owned && g.open)
    .reduce<FriendGoal | null>(
      (best, g) => (best && share(best) >= share(g) ? best : g),
      null,
    );
}
