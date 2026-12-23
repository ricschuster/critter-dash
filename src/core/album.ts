/**
 * The sticker album (docs/design/10_release_quality.md, "Long-term goals"):
 * forty goals on five pages, what they pay, and the friends they bring. Pure:
 * `awardAlbum` hands out all that is due and is safe to call at any time.
 */
import { boxCount } from "./boxKinds";
import { findHat, findWearable, NATURAL } from "./cosmetics";
import {
  findSpecies,
  STARTER_SPECIES,
  startingStats,
  TERRAINS,
} from "./critters";
import { GADGETS, TIER_INFO } from "./gadgets";
import { HABITAT_ITEMS, HABITAT_SPOTS } from "./habitat";
import { STREAK_BOX_EVERY } from "./modes/settle";
import { allTrailMedals, countGolds, starCount } from "./modes/state";
import { cupsWon, findOwned, type Profile } from "./profile";
import { addFriend } from "./rewards";
import { type FestivalId, FRIEND_TOKENS } from "./season";
import { emptyAlbum, RULE_IDS, type Tally } from "./tally";

export type PageId = "racing" | "training" | "collecting" | "friends" | "silly";

export interface AlbumPage {
  id: PageId;
  name: string;
  /** Hat or colour for the full page, found nowhere else. */
  reward: string;
}

export const ALBUM_PAGES: readonly AlbumPage[] = [
  { id: "racing", name: "Racing", reward: "winners-wreath" },
  { id: "training", name: "Training", reward: "propeller-cap" },
  { id: "collecting", name: "Collecting", reward: "pearl" },
  { id: "friends", name: "Friends", reward: "heart-boppers" },
  { id: "silly", name: "Silly", reward: "pancake-hat" },
];
export const GOALS_PER_PAGE = 8;

/** The picture on a sticker; icons are those of the UI kit. */
export type StickerArt =
  | { icon: GoalIcon }
  | { critter: string; hat?: string }
  | { gadget: string }
  | { hat: string }
  | { item: string };
export type GoalIcon =
  | "flag"
  | "medal"
  | "flame"
  | "trophy"
  | "acorn"
  | "star"
  | "train"
  | "bolt"
  | "box"
  | "gadgets"
  | "up"
  | "heart"
  | "edit"
  | "laugh"
  | "rain"
  | "colour"
  | "coin"
  | "clock";

export interface Goal {
  id: string;
  page: PageId;
  words: string;
  art: StickerArt;
  target: number;
  coins: number;
  /** How far the player is; may go past the target. */
  progress: (p: Profile) => number;
}

/** About what a training run adds to a skill. */
const POINTS_PER_RUN = 4;

const sum = (list: readonly number[]) => list.reduce((a, b) => a + b, 0);
const count = <T>(list: readonly T[], ok: (x: T) => boolean) =>
  list.filter(ok).length;

const goal = (
  page: PageId,
  id: string,
  words: string,
  art: StickerArt,
  target: number,
  coins: number,
  progress: (p: Profile) => number,
): Goal => ({ id, page, words, art, target, coins, progress });

/** Hats that are on more than one head: how many heads the top one is on. */
function mostOfOneHat(p: Profile): number {
  const hats = p.critters.flatMap((c) => c.hat ?? []);
  return Math.max(0, ...hats.map((h) => count(hats, (x) => x === h)));
}

/** Eight a page, easiest first. */
export const GOALS: readonly Goal[] = [
  goal(
    "racing",
    "race-1",
    "Run a race",
    { critter: "fox" },
    1,
    10,
    (p) => p.racesRun,
  ),
  goal(
    "racing",
    "win-1",
    "Win a race",
    { icon: "medal" },
    1,
    10,
    (p) => p.album.tally.wins,
  ),
  goal(
    "racing",
    "race-25",
    "Run 25 races",
    { icon: "flag" },
    25,
    25,
    (p) => p.racesRun,
  ),
  goal("racing", "cup-3", "Win 3 cups", { icon: "trophy" }, 3, 40, cupsWon),
  goal(
    "racing",
    "win-20",
    "Win 20 races",
    { critter: "hare", hat: "crown" },
    20,
    40,
    (p) => p.album.tally.wins,
  ),
  goal(
    "racing",
    "streak-5",
    "Wild streak of 5",
    { icon: "flame" },
    5,
    40,
    (p) => p.modes.bestStreak,
  ),
  goal("racing", "acorn", "Win all 6 cups", { icon: "acorn" }, 6, 100, cupsWon),
  goal(
    "racing",
    "star-6",
    "Win all 6 Star Cups",
    { icon: "star" },
    6,
    300,
    starCount,
  ),

  goal(
    "training",
    "train-1",
    "Train once",
    { critter: "beaver" },
    1,
    10,
    (p) => p.album.tally.runs,
  ),
  goal("training", "perfect-1", "Get 3 stars", { icon: "star" }, 1, 10, (p) =>
    sum(Object.values(p.album.tally.perfect)),
  ),
  goal(
    "training",
    "train-20",
    "Train 20 times",
    { icon: "train" },
    20,
    25,
    (p) => p.album.tally.runs,
  ),
  goal(
    "training",
    "perfect-4",
    "3 stars in all 4 skills",
    { critter: "otter" },
    TERRAINS.length,
    30,
    (p) => count(TERRAINS, (t) => p.album.tally.perfect[t] > 0),
  ),
  goal(
    "training",
    "skill-50",
    "Get a skill to 50",
    { icon: "up" },
    50,
    30,
    (p) => Math.max(...p.critters.flatMap((c) => Object.values(c.stats))),
  ),
  goal(
    "training",
    "perfect-25",
    "Get 3 stars 25 times",
    { critter: "goat", hat: "beanie" },
    25,
    50,
    (p) => sum(Object.values(p.album.tally.perfect)),
  ),
  goal(
    "training",
    "trail-gold-12",
    "Win 12 trail golds",
    { icon: "medal" },
    12,
    100,
    (p) => countGolds(allTrailMedals(p.modes)),
  ),
  goal(
    "training",
    "skill-100",
    "One friend, 4 skills at 100",
    { icon: "bolt" },
    TERRAINS.length,
    200,
    (p) =>
      Math.max(
        ...p.critters.map((c) => count(TERRAINS, (t) => c.stats[t] >= 100)),
      ),
  ),

  goal(
    "collecting",
    "box-1",
    "Open a box",
    { icon: "box" },
    1,
    10,
    (p) => p.album.tally.boxes,
  ),
  goal(
    "collecting",
    "gadget-8",
    "Own 8 gadgets",
    { gadget: "snail-turbo" },
    8,
    25,
    (p) => Object.keys(p.gadgets).length,
  ),
  goal("collecting", "hat-5", "Own 5 hats", { hat: "party-hat" }, 5, 25, (p) =>
    count(p.cosmetics, (id) => findHat(id) !== undefined),
  ),
  goal(
    "collecting",
    "top-level",
    "A gadget at its top level",
    { icon: "gadgets" },
    1,
    30,
    (p) =>
      count(
        GADGETS,
        (g) => (p.gadgets[g.id] ?? 0) >= TIER_INFO[g.tier].topLevel,
      ),
  ),
  goal(
    "collecting",
    "box-25",
    "Open 25 boxes",
    { critter: "red-panda" },
    25,
    40,
    (p) => p.album.tally.boxes,
  ),
  goal(
    "collecting",
    "home-6",
    "Fill all 6 spots at home",
    { item: "mushroom-cottage" },
    HABITAT_SPOTS.length,
    50,
    (p) => count(HABITAT_SPOTS, (s) => p.habitat[s] !== null),
  ),
  goal(
    "collecting",
    "gadget-all",
    "Own every gadget",
    { gadget: "comet-carrot" },
    GADGETS.length,
    100,
    (p) => Object.keys(p.gadgets).length,
  ),
  goal(
    "collecting",
    "home-all",
    `Own all ${HABITAT_ITEMS.length} home things`,
    { item: "rainbow" },
    HABITAT_ITEMS.length,
    300,
    (p) => count(HABITAT_ITEMS, (i) => p.habitatOwned.includes(i.id)),
  ),

  goal(
    "friends",
    "train-3",
    "Train 3 friends",
    { critter: "flying-squirrel" },
    3,
    15,
    (p) => p.album.tally.trained.length,
  ),
  goal(
    "friends",
    "friend-4",
    "Have 4 friends",
    { icon: "heart" },
    4,
    15,
    (p) => p.critters.length,
  ),
  goal(
    "friends",
    "dressed-3",
    "3 friends wear a hat",
    { critter: "puffin", hat: "flower-crown" },
    3,
    20,
    (p) => count(p.critters, (c) => c.hat !== null),
  ),
  goal(
    "friends",
    "relay-1",
    "Win a relay medal",
    { icon: "medal" },
    1,
    20,
    (p) => count(p.modes.relays, (m) => m > 0),
  ),
  goal(
    "friends",
    "raced-6",
    "Race with 6 friends",
    { icon: "flag" },
    6,
    30,
    (p) => p.album.tally.raced.length,
  ),
  goal(
    "friends",
    "friend-8",
    "Have 8 friends",
    { critter: "hedgehog" },
    8,
    40,
    (p) => p.critters.length,
  ),
  goal(
    "friends",
    "relay-gold-3",
    "Win 3 relay golds",
    { critter: "barn-owl" },
    3,
    60,
    (p) => countGolds(p.modes.relays),
  ),
  goal(
    "friends",
    "friend-10",
    "Have 10 friends",
    { critter: "fox", hat: "party-hat" },
    10,
    100,
    (p) => p.critters.length,
  ),

  goal("silly", "name-2", "Name 2 friends", { icon: "edit" }, 2, 10, (p) =>
    count(p.critters, (c) => c.name !== findSpecies(c.speciesId)?.name),
  ),
  goal(
    "silly",
    "silly-3",
    "3 silly moments in races",
    { icon: "laugh" },
    3,
    10,
    (p) => p.album.tally.silly,
  ),
  goal(
    "silly",
    "paint-1",
    "Give a friend a new colour",
    { icon: "colour" },
    1,
    10,
    (p) => count(p.critters, (c) => c.colour !== NATURAL),
  ),
  goal(
    "silly",
    "twins",
    "2 friends in the same hat",
    { hat: "pirate-hat" },
    2,
    15,
    mostOfOneHat,
  ),
  goal(
    "silly",
    "whisker",
    "Win by a whisker",
    { icon: "clock" },
    1,
    20,
    (p) => p.album.tally.whiskers,
  ),
  goal(
    "silly",
    "rules-4",
    "Try all 4 special rules",
    { icon: "rain" },
    RULE_IDS.length,
    30,
    (p) => p.album.tally.rules.length,
  ),
  goal(
    "silly",
    "gadgets-8",
    "Race with 8 gadgets",
    { critter: "beaver", hat: "pirate-hat" },
    8,
    40,
    (p) => p.album.tally.gadgets.length,
  ),
  goal(
    "silly",
    "rich",
    "Save up 1000 coins",
    { icon: "coin" },
    1000,
    50,
    (p) => p.coins,
  ),
];

export function findGoal(id: string): Goal | undefined {
  return GOALS.find((g) => g.id === id);
}

/** What these stickers pay together. */
export const goalCoins = (ids: readonly string[]): number =>
  sum(ids.map((id) => findGoal(id)?.coins ?? 0));

export const pageGoals = (page: PageId): Goal[] =>
  GOALS.filter((g) => g.page === page);

export const hasSticker = (p: Profile, id: string): boolean =>
  p.album.earned.includes(id);

/** Whole steps towards a goal; full once its sticker is in the album. */
export function goalProgress(p: Profile, g: Goal): number {
  return hasSticker(p, g.id)
    ? g.target
    : Math.min(g.target, Math.max(0, Math.floor(g.progress(p))));
}

export interface PageProgress {
  have: number;
  of: number;
  /** New stickers not looked at yet. */
  fresh: number;
}

export function pageProgress(p: Profile, page: PageId): PageProgress {
  const goals = pageGoals(page);
  return {
    have: count(goals, (g) => hasSticker(p, g.id)),
    of: goals.length,
    fresh: count(goals, (g) => p.album.fresh.includes(g.id)),
  };
}

/** The player has looked at a page: its stickers are no longer new. */
export function markPageSeen(p: Profile, page: PageId): Profile {
  const fresh = p.album.fresh.filter((id) => findGoal(id)?.page !== page);
  return fresh.length === p.album.fresh.length
    ? p
    : { ...p, album: { ...p.album, fresh } };
}

/* New friends for what a player has done. */

/** What is counted for a friend. */
export type RewardSource =
  | "stickers"
  | "stars"
  /** Boxes opened, of any kind. */
  | "boxes"
  /** Things to wear owned, for any place. */
  | "wear"
  | "events"
  /** Different visitors met. */
  | "visitors"
  | "gadgets"
  /** The best wild streak. */
  | "streak"
  /** Tokens of one festival, which only come while it runs. */
  | "festival";

export interface FriendReward {
  source: RewardSource;
  count: number;
  speciesId: string;
  /** Only for the source "festival". */
  festival?: FestivalId;
}

/**
 * A species the game does not know yet is passed over, and handed out at the
 * first award after it exists.
 */
export const FRIEND_REWARDS: readonly FriendReward[] = [
  { source: "stickers", count: 12, speciesId: "turtle" },
  { source: "stickers", count: 28, speciesId: "frog" },
  { source: "stars", count: 3, speciesId: "koala" },
  { source: "stars", count: 6, speciesId: "bat" },
  { source: "boxes", count: 10, speciesId: "pig" },
  { source: "wear", count: 8, speciesId: "monkey" },
  { source: "events", count: 1, speciesId: "penguin" },
  { source: "visitors", count: 5, speciesId: "seal" },
  { source: "gadgets", count: 12, speciesId: "octopus" },
  { source: "streak", count: 6, speciesId: "cougar" },
  { source: "events", count: 3, speciesId: "lion" },
  ...(
    [
      ["winter", "reindeer"],
      ["spring", "easter-bunny"],
      ["lantern", "spider"],
    ] as const
  ).map(([festival, speciesId]) => ({
    source: "festival" as const,
    count: FRIEND_TOKENS,
    speciesId,
    festival,
  })),
];

function rewardCount(p: Profile, { source, festival }: FriendReward): number {
  switch (source) {
    case "stickers":
      return p.album.earned.length;
    case "stars":
      return starCount(p);
    case "boxes":
      return p.album.tally.boxes;
    case "wear":
      return count(p.cosmetics, (id) => findWearable(id) !== undefined);
    case "events":
      return p.eventsWon;
    case "visitors":
      return p.visitor.met.length;
    case "gadgets":
      return Object.keys(p.gadgets).length;
    case "streak":
      return p.modes.bestStreak;
    case "festival":
      return p.festival?.id === festival ? (p.festival?.tokens ?? 0) : 0;
  }
}

export interface FriendProgress extends FriendReward {
  have: number;
  /** The game has this species. */
  known: boolean;
  owned: boolean;
}

export function friendProgress(
  p: Profile,
  rewards: readonly FriendReward[] = FRIEND_REWARDS,
): FriendProgress[] {
  return rewards.map((r) => ({
    ...r,
    have: rewardCount(p, r),
    known: findSpecies(r.speciesId) !== undefined,
    owned: findOwned(p, r.speciesId) !== undefined,
  }));
}

/** The new friend has been shown. */
export function markWelcomed(p: Profile, speciesId: string): Profile {
  return {
    ...p,
    album: {
      ...p.album,
      welcome: p.album.welcome.filter((id) => id !== speciesId),
    },
  };
}

function awardOnce(p: Profile, rewards: readonly FriendReward[]): Profile {
  let next = p;
  const met = GOALS.filter(
    (g) => !hasSticker(p, g.id) && g.progress(p) >= g.target,
  );
  if (met.length > 0) {
    const ids = met.map((g) => g.id);
    next = {
      ...next,
      coins: next.coins + sum(met.map((g) => g.coins)),
      album: {
        ...next.album,
        earned: [...next.album.earned, ...ids],
        fresh: [...next.album.fresh, ...ids],
      },
    };
  }
  const hats = ALBUM_PAGES.filter(
    ({ id, reward }) =>
      !next.cosmetics.includes(reward) &&
      pageGoals(id).every((g) => hasSticker(next, g.id)),
  ).map((page) => page.reward);
  if (hats.length > 0)
    next = { ...next, cosmetics: [...next.cosmetics, ...hats] };
  for (const f of friendProgress(next, rewards)) {
    if (!f.known || f.owned || f.have < f.count) continue;
    next = addFriend(next, f.speciesId);
    next = {
      ...next,
      album: { ...next.album, welcome: [...next.album.welcome, f.speciesId] },
    };
  }
  return next;
}

/**
 * Everything due: stickers with their coins, the reward of a full page, and new
 * friends. One award may meet the next goal, so it goes on until nothing is
 * left; then the same profile comes back.
 */
export function awardAlbum(
  p: Profile,
  rewards: readonly FriendReward[] = FRIEND_REWARDS,
): Profile {
  let now = p;
  for (;;) {
    const next = awardOnce(now, rewards);
    if (next === now) return now;
    now = next;
  }
}

/**
 * What a save from before the album shows of its past, so that it does not start
 * from nothing. Never more than was really done, or close to it.
 */
export function tallyFromPast(p: Profile): Tally {
  const golds =
    countGolds(allTrailMedals(p.modes)) + countGolds(p.modes.relays);
  let points = 0;
  const trained: string[] = [];
  for (const { speciesId, stats } of p.critters) {
    const species = findSpecies(speciesId);
    if (!species) continue;
    const total = sum(Object.values(stats));
    const start = sum(Object.values(startingStats(species)));
    if (STARTER_SPECIES.includes(speciesId)) {
      points += Math.max(0, total - start);
      if (total > start) trained.push(speciesId);
      // A friend won later joins with four equal skills.
    } else if (new Set(Object.values(stats)).size > 1) trained.push(speciesId);
  }
  const won =
    sum(p.steps) +
    cupsWon(p) +
    golds +
    Math.floor(p.modes.bestStreak / STREAK_BOX_EVERY);
  return {
    ...emptyAlbum().tally,
    runs: Math.floor(points / POINTS_PER_RUN),
    trained,
    wins: Math.min(p.racesRun, cupsWon(p) + golds),
    raced: p.racesRun > 0 ? [p.activeCritter] : [],
    boxes: Math.max(0, won - boxCount(p)),
  };
}
