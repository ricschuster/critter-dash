/** The gadget cards of the race setup: best matches first. */

import type { CupRace } from "../core/cups";
import { gadgetAtLevel } from "../core/gadgets";
import { matchScore, type Profile } from "../core/profile";
import type { Gadget, Team } from "../core/types";

export interface GadgetCard {
  gadget: Gadget;
  level: number;
  score: number;
  good: boolean;
}

/** A good match saves at least this share of what the best one does. */
const GOOD_SHARE = 0.6;
/** Most cards marked: on even tracks nearly every gadget would pass. */
const MOST_GOOD = 2;

export function gadgetCards(
  p: Profile,
  { track, rule }: Pick<CupRace, "track" | "rule">,
  /** Who races it in a relay. */
  team?: Team,
): GadgetCard[] {
  const cards = Object.entries(p.gadgets).map(([id, level]) => {
    const gadget = gadgetAtLevel(id, level);
    return { gadget, level, score: matchScore(gadget, track, rule, team) };
  });
  const best = Math.max(...cards.map((c) => c.score));
  return cards
    .sort((a, b) => b.score - a.score)
    .map((c, i) => ({
      ...c,
      good: i < MOST_GOOD && c.score > 0 && c.score >= GOOD_SHARE * best,
    }));
}

/** Last time's gadget if it suits this track, or else the best match. */
export function firstChoice(p: Profile, cards: readonly GadgetCard[]): string {
  const last = cards.find((c) => c.gadget.id === p.lastGadget);
  return (last?.good ? last : cards[0])?.gadget.id ?? "";
}
