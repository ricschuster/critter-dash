/**
 * What a player does in a festival (docs/design/11_playtest_wishes.md, E):
 * tokens for every race and training run, and the presents they reach, handed
 * out at once. When and what the festivals are is in season.ts.
 */
import {
  addBoxes,
  type BoxKind,
  sumSpecial,
  type WonSpecial,
} from "./boxKinds";
import { findSpecies } from "./critters";
import { findOwned, type Profile } from "./profile";
import { addFriend, cupScale } from "./rewards";
import {
  type FestivalId,
  type FestivalRun,
  type FestivalState,
  festivalOf,
  type Gift,
  isFestival,
  stepsReached,
  type TrackStep,
  trackStep,
} from "./season";

export const RUN_TOKENS = 1;
/** Instead of a present the player has already, before the cup scale. */
export const DOUBLE_PRESENT_COINS = 100;

export const raceTokens = (place: number): number =>
  place === 1 ? 3 : place <= 3 ? 2 : 1;

export interface GivenPresent extends TrackStep {
  /**
   * "double": owned already, so it paid coins. "later": a friend whose species
   * this version does not have yet; `awardAlbum` brings it once it does.
   */
  got: "new" | "double" | "later";
  /** Coins paid, with the cup scale. */
  coins: number;
}

/** What one race or training run brought in a festival. */
export interface FestivalGain {
  id: FestivalId;
  year: number;
  /** Tokens won, and the count after it. */
  tokens: number;
  total: number;
  presents: GivenPresent[];
  /** What comes after them, as it would be paid now, and the tokens to it. */
  next: TrackStep & { left: number };
  /** All coins and boxes of the presents; `special` is a part of `boxes`. */
  coins: number;
  boxes: number;
  special: WonSpecial;
}

/** Where a player is in a run of a festival; at the start if new to it. */
export function festivalState(
  p: Pick<Profile, "festival">,
  { id, year }: Pick<FestivalRun, "id" | "year">,
): FestivalState {
  const { festival } = p;
  return festival?.id === id && festival.year === year
    ? festival
    : { id, year, tokens: 0, given: 0 };
}

/** The present a player gets next, and how many tokens are still missing. */
export function nextPresent(
  state: Pick<FestivalState, "id" | "tokens">,
): TrackStep & { left: number } {
  const step = trackStep(state.id, stepsReached(state.id, state.tokens));
  return { ...step, left: step.tokens - state.tokens };
}

/** Is this thing or friend the player's? Never for coins and boxes. */
export function ownsGift(p: Profile, gift: Gift): boolean {
  switch (gift.kind) {
    case "wear":
      return p.cosmetics.includes(gift.id);
    case "item":
      return p.habitatOwned.includes(gift.id);
    case "friend":
      return findOwned(p, gift.speciesId) !== undefined;
    default:
      return false;
  }
}

/** What a present is worth to this player now: coins for a double. */
export function giftFor(p: Profile, gift: Gift): Gift {
  const coins = ownsGift(p, gift)
    ? DOUBLE_PRESENT_COINS
    : gift.kind === "coins"
      ? gift.coins
      : null;
  if (coins === null) return gift;
  return { kind: "coins", coins: Math.round(coins * cupScale(p.cup)) };
}

/** Presents handed out since the player last looked at them. */
export const newPresents = ({
  given,
  seen = 0,
}: Pick<FestivalState, "given" | "seen">): number => Math.max(0, given - seen);

/** The player looks at the presents of the festival they last played in. */
export function markPresentsSeen(p: Profile): Profile {
  const { festival } = p;
  if (!festival || newPresents(festival) === 0) return p;
  return { ...p, festival: { ...festival, seen: festival.given } };
}

function give(
  p: Profile,
  gift: Gift,
): { profile: Profile } & Pick<GivenPresent, "got" | "coins"> {
  const fresh = (profile: Profile) => ({
    profile,
    got: "new" as const,
    coins: 0,
  });
  const now = giftFor(p, gift);
  switch (now.kind) {
    case "coins":
      return {
        profile: { ...p, coins: p.coins + now.coins },
        got: gift.kind === "coins" ? "new" : "double",
        coins: now.coins,
      };
    case "wear":
      return fresh({ ...p, cosmetics: [...p.cosmetics, now.id] });
    case "item":
      return fresh({ ...p, habitatOwned: [...p.habitatOwned, now.id] });
    case "box":
      return fresh(addBoxes(p, now.box));
    case "friend": {
      const { speciesId } = now;
      if (!findSpecies(speciesId))
        return { profile: p, got: "later", coins: 0 };
      const joined = addFriend(p, speciesId);
      const welcome = [...joined.album.welcome, speciesId];
      return fresh({ ...joined, album: { ...joined.album, welcome } });
    }
  }
}

const boxOf = (kind: BoxKind): WonSpecial =>
  kind === "surprise" ? {} : { [kind]: 1 };

/**
 * Adds tokens on a day and hands out every present they reach. Without a day,
 * or when no festival runs on it, nothing changes and `gain` is null.
 */
export function earnTokens(
  p: Profile,
  tokens: number,
  day?: number,
): { profile: Profile; gain: FestivalGain | null } {
  const run = day === undefined ? null : festivalOf(day);
  if (!run || tokens < 1) return { profile: p, gain: null };
  const was = festivalState(p, run);
  const total = was.tokens + tokens;
  const gain: FestivalGain = {
    id: run.id,
    year: run.year,
    tokens,
    total,
    presents: [],
    next: nextPresent({ id: run.id, tokens: total }),
    coins: 0,
    boxes: 0,
    special: {},
  };
  let profile = p;
  const reached = stepsReached(run.id, total);
  for (let i = was.given; i < reached; i++) {
    const step = trackStep(run.id, i);
    const { profile: after, got, coins } = give(profile, step.gift);
    profile = after;
    gain.presents.push({ ...step, got, coins });
    gain.coins += coins;
    if (step.gift.kind !== "box") continue;
    gain.boxes++;
    gain.special = sumSpecial(gain.special, boxOf(step.gift.box));
  }
  gain.next.gift = giftFor(profile, gain.next.gift);
  const festival = { ...was, tokens: total, given: reached };
  return { profile: { ...profile, festival }, gain };
}

/** From a save file; null for what is none. A present is never given twice. */
export function cleanFestival(raw: unknown): FestivalState | null {
  if (typeof raw !== "object" || raw === null) return null;
  const { id, year, tokens, given, seen } = raw as Record<string, unknown>;
  const whole = (x: unknown): x is number =>
    typeof x === "number" && Number.isSafeInteger(x) && x >= 0;
  if (!isFestival(id) || !whole(year)) return null;
  const count = whole(tokens) ? Math.min(tokens, 100_000) : 0;
  const reached = stepsReached(id, count);
  const handed = whole(given) ? Math.min(given, reached) : reached;
  return {
    id,
    year,
    tokens: count,
    given: handed,
    ...(whole(seen) && { seen: Math.min(seen, handed) }),
  };
}
