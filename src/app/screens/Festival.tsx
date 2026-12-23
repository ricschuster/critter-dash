/**
 * The festival page: the tokens, the track of presents and what comes next.
 * Between two festivals it shows what the next one will bring.
 */
import type { ComponentChildren } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { boxesOf } from "../../core/boxKinds";
import { findWearable } from "../../core/cosmetics";
import {
  festivalState,
  giftFor,
  markPresentsSeen,
  nextPresent,
  ownsGift,
  RUN_TOKENS,
  raceTokens,
} from "../../core/festival";
import type { Profile } from "../../core/profile";
import {
  type FestivalId,
  type FestivalNow,
  type FestivalRun,
  festivalOf,
  findFestival,
  type Gift,
  MORE_EVERY,
  nextFestival,
  trackStep,
} from "../../core/season";
import type { ThemeId } from "../../core/types";
import { Button, Card, Icon, type IconName, TopBar } from "../../ui/kit";
import { GiftPic, giftName, TokenBar, TokenPic } from "../../ui/kit/festive";
import { countdown, startDate } from "../festivalWords";
import { Hills } from "../Hills";
import { markFestivalSeen } from "../hints";
import { MoreBelow } from "../MoreBelow";
import type { Screen } from "../screen";
import type { GameStore } from "../store";
import { themeVars } from "../themeColours";
import { useToday } from "../today";
import type { ScreenProps } from "./index";

const WORLDS: Record<FestivalId, ThemeId> = {
  winter: "snow",
  spring: "meadow",
  summer: "beach",
  lantern: "autumn",
};

export function Festival({ store, profile }: ScreenProps<"festival">) {
  const day = useToday();
  const now = festivalOf(day);
  const run = now ?? nextFestival(day);
  const list = useRef<HTMLDivElement>(null);
  return (
    <div
      class={`cd-screen cd-festival ${run.id}`}
      style={themeVars(WORLDS[run.id])}
    >
      <Hills />
      <TopBar
        title={findFestival(run.id).name}
        coins={profile.coins}
        onBack={() => store.back()}
      />
      <div class={`cd-festival-body${now ? "" : " later"}`} ref={list}>
        {now ? (
          <Running
            key={`${now.id}${now.year}`}
            store={store}
            profile={profile}
            now={now}
          />
        ) : (
          <Coming profile={profile} run={run} day={day} />
        )}
      </div>
      <MoreBelow of={list} />
    </div>
  );
}

/** Where a present is used; null where there is nothing to do with it. */
function placeOf(p: Profile, gift: Gift): Screen | null {
  switch (gift.kind) {
    case "wear": {
      const place = findWearable(gift.id)?.slot;
      return { id: "shop", tab: "wear", ...(place && { place }) };
    }
    case "item":
      return { id: "shop", tab: "home" };
    case "friend":
      return { id: "album", tab: "friends" };
    case "box":
      return boxesOf(p, gift.box) > 0 ? { id: "box" } : null;
    default:
      return null;
  }
}

function Running({
  store,
  profile,
  now,
}: {
  store: GameStore;
  profile: Profile;
  now: FestivalNow;
}) {
  const { id } = now;
  const { token, track } = findFestival(id);
  const state = festivalState(profile, now);
  /** What was new when the page opened stays marked while it is open. */
  const [seen] = useState(state.seen ?? 0);
  useEffect(
    () => store.update((p) => markFestivalSeen(markPresentsSeen(p), now)),
    [store, state.given],
  );
  const next = nextPresent(state);
  const gift = giftFor(profile, next.gift);
  const steps = [...track, trackStep(id, Math.max(track.length, state.given))];
  return (
    <>
      <div class="cd-festival-side">
        <Card class="cd-festival-head">
          <TokenPic festival={id} size={62} />
          <span class="cd-festival-count">
            <b>{state.tokens}</b>
            <small>
              {state.tokens === 1 ? token.name.toLowerCase() : token.many}
            </small>
          </span>
          <span class="cd-event-days">
            <Icon name="clock" size={20} />
            {now.daysLeft === 1 ? "Ends today" : `${now.daysLeft} days left`}
          </span>
        </Card>
        <Card class="cd-festival-next">
          <span class="cd-festival-next-pic">
            <GiftPic gift={gift} festival={id} />
          </span>
          <span class="cd-festival-next-words">
            <small>Next present</small>
            <b>{giftName(gift)}</b>
            <TokenBar have={state.tokens} need={next.tokens} />
            <span class="cd-festival-more">
              {next.left} more
              <TokenPic festival={id} size={22} />
            </span>
          </span>
        </Card>
        <HowTo id={id} />
      </div>
      <div class="cd-gifts">
        {steps.map((step, i) => {
          const last = i === track.length;
          const given = i < state.given && !last;
          return (
            <GiftTile
              key={i}
              gift={given ? step.gift : giftFor(profile, step.gift)}
              festival={id}
              tokens={last ? null : step.tokens}
              given={given}
              fresh={given && i >= seen}
              next={i === state.given || (last && state.given >= i)}
              go={given ? placeOf(profile, step.gift) : null}
              store={store}
            />
          );
        })}
      </div>
    </>
  );
}

function GiftTile(p: {
  gift: Gift;
  festival: FestivalId;
  /** Null for the one that comes again and again. */
  tokens: number | null;
  given: boolean;
  fresh: boolean;
  next: boolean;
  go: Screen | null;
  store: GameStore;
}) {
  const { go } = p;
  const name = giftName(p.gift);
  const at = p.tokens === null ? `every ${MORE_EVERY} more` : `${p.tokens}`;
  const words = `${name}, ${p.given ? "yours" : at}${p.fresh ? ", new" : ""}`;
  const look = `cd-gift${p.given ? " given" : ""}${p.next ? " next" : ""}`;
  const inside: ComponentChildren = (
    <>
      <span class="cd-gift-pic">
        <GiftPic gift={p.gift} festival={p.festival} />
      </span>
      <span class="cd-gift-at">
        <TokenPic festival={p.festival} size={18} />
        {p.tokens ?? `+${MORE_EVERY}`}
      </span>
      {p.given && (
        <span class="cd-gift-tick">
          <Icon name="tick" size={18} />
        </span>
      )}
      {p.fresh && <span class="cd-new-mark">New</span>}
    </>
  );
  return go ? (
    <button
      type="button"
      class={look}
      aria-label={words}
      onClick={() => p.store.go(go)}
    >
      {inside}
    </button>
  ) : (
    <span class={look} role="img" aria-label={words}>
      {inside}
    </span>
  );
}

const WAYS: readonly { icon: IconName; words: string; tokens: number }[] = [
  { icon: "train", words: "Train", tokens: RUN_TOKENS },
  { icon: "flag", words: "Race", tokens: raceTokens(6) },
  { icon: "medal", words: "Top 3", tokens: raceTokens(3) },
  { icon: "trophy", words: "Win", tokens: raceTokens(1) },
];

/** What a race and a run bring, in four small pictures. */
function HowTo({ id }: { id: FestivalId }) {
  return (
    <Card class="cd-festival-ways">
      {WAYS.map(({ icon, words, tokens }) => (
        <span key={words}>
          <Icon name={icon} size={24} />
          <small>{words}</small>
          <b>
            +{tokens}
            <TokenPic festival={id} size={19} />
          </b>
        </span>
      ))}
    </Card>
  );
}

function Coming(p: { profile: Profile; run: FestivalRun; day: number }) {
  const { id } = p.run;
  const { friend, wearables, item, token } = findFestival(id);
  const things: Gift[] = [
    ...wearables.map((w): Gift => ({ kind: "wear", id: w })),
    { kind: "item", id: item },
  ];
  // The summer one has a rare box in the place of a friend.
  const large: Gift = friend
    ? { kind: "friend", speciesId: friend }
    : { kind: "box", box: "legendary" };
  const tick = (gift: Gift) =>
    ownsGift(p.profile, gift) && (
      <span class="cd-gift-tick" role="img" aria-label="Yours">
        <Icon name="tick" size={18} />
      </span>
    );
  return (
    <>
      <Card class="cd-festival-head">
        <TokenPic festival={id} size={62} />
        <span class="cd-festival-start">
          <b>Starts on {startDate(p.run)}</b>
          <span>{countdown(p.run, p.day)}</span>
        </span>
      </Card>
      <Card class="cd-festival-brings">
        <span class="cd-festival-friend">
          <GiftPic gift={large} festival={id} />
          {tick(large)}
        </span>
        <span class="cd-festival-friend-words">
          <b>{giftName(large)}</b>
          <span>{friend ? "wants to be your friend" : "waits for you"}</span>
        </span>
      </Card>
      <div class="cd-gifts things">
        {things.map((gift) => (
          <span class="cd-gift" key={giftName(gift)}>
            <span class="cd-gift-pic">
              <GiftPic gift={gift} festival={id} />
            </span>
            <small>{giftName(gift)}</small>
            {tick(gift)}
          </span>
        ))}
      </div>
      <Card class="cd-festival-tell">Race and train to win {token.many}!</Card>
    </>
  );
}

/** At home while a festival runs: the tokens, and how many presents are new. */
export function FestivalButton(p: {
  store: GameStore;
  profile: Profile;
  now: FestivalNow;
  hint: boolean;
}) {
  const { id } = p.now;
  const { tokens, given, seen = 0 } = festivalState(p.profile, p.now);
  const fresh = Math.max(0, given - seen);
  const { name } = findFestival(id);
  return (
    <Button
      size="tile"
      class="cd-festival-btn"
      label={`${name}, ${tokens}${fresh > 0 ? `, ${fresh} new` : ""}`}
      hint={p.hint}
      badge={fresh}
      onClick={() => p.store.go({ id: "festival" })}
    >
      <TokenPic festival={id} size={34} />
      {tokens}
    </Button>
  );
}
