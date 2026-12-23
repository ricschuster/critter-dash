/** The collection: every friend, and the sticker book. */
import { useEffect, useState } from "preact/hooks";
import { play } from "../../audio/effects";
import { critterSound } from "../../audio/ids";
import { GOALS } from "../../core/album";
import { type FriendGoal, friendGoals, nextFriend } from "../../core/friends";
import { modeOpen } from "../../core/modes";
import { findOwned } from "../../core/profile";
import { GUESTS } from "../../core/visitor";
import { Icon, TopBar } from "../../ui/kit";
import { useToday } from "../today";
import { GuestBook } from "../visitorParts";
import { FriendGrid, MissingFriend, NextFriend } from "./Friends";
import { FriendView } from "./FriendView";
import type { ScreenProps } from "./index";
import { StickerBook, type StickerDetail, StickerDetails } from "./StickerBook";

type Tab = "friends" | "stickers" | "guests";

export function Album({ store, screen, profile }: ScreenProps<"album">) {
  const { earned, fresh } = profile.album;
  const [tab, setTab] = useState<Tab>(
    screen.tab ?? (fresh.length > 0 ? "stickers" : "friends"),
  );
  // A window of this screen may lead to its other half.
  useEffect(() => {
    if (screen.tab) setTab(screen.tab);
  }, [screen]);
  /** The friend shown large, or the missing one in a window. */
  const [seen, setSeen] = useState<string | null>(null);
  const [wanted, setWanted] = useState<FriendGoal | null>(null);
  const [detail, setDetail] = useState<StickerDetail | null>(null);
  const day = useToday();
  const goals = friendGoals(profile, day);
  const have = goals.filter((g) => g.owned).length;
  const next = nextFriend(
    tab === "friends" ? goals : goals.filter((g) => g.source === "stickers"),
  );
  const friend = findOwned(profile, seen ?? "");
  const open = (goal: FriendGoal) =>
    goal.owned ? setSeen(goal.speciesId) : setWanted(goal);
  if (friend)
    return (
      <FriendView
        store={store}
        profile={profile}
        friend={friend}
        onOther={(by) => {
          const mine = goals.filter((g) => g.owned);
          const at = mine.findIndex((g) => g.speciesId === seen);
          const to = mine[(at + by + mine.length) % mine.length];
          if (!to) return;
          setSeen(to.speciesId);
          const motif = critterSound(to.speciesId);
          if (motif) play(motif);
        }}
        onBack={() => setSeen(null)}
      />
    );
  const tabs = [
    {
      id: "friends",
      name: "Friends",
      icon: "heart",
      n: have,
      of: goals.length,
    },
    {
      id: "stickers",
      name: "Stickers",
      icon: "album",
      n: earned.length,
      of: GOALS.length,
    },
    // They come after the first cup, and then stay.
    ...(modeOpen(profile, "visit", 1).open
      ? ([
          {
            id: "guests",
            name: "Guests",
            icon: "home",
            n: profile.visitor.met.length,
            of: GUESTS.length,
          },
        ] as const)
      : []),
  ] as const;
  return (
    <div class={`cd-screen cd-album ${tab}`}>
      <TopBar title="Album" coins={profile.coins} onBack={() => store.back()} />
      <div class="cd-album-body">
        <div class="cd-album-side">
          <div class={`cd-album-halves n${tabs.length}`} role="tablist">
            {tabs.map((t) => (
              <button
                type="button"
                role="tab"
                key={t.id}
                data-sound="select"
                class={t.id === tab ? "on" : ""}
                aria-label={`${t.name}, ${t.n} of ${t.of}`}
                aria-selected={t.id === tab}
                onClick={() => setTab(t.id)}
              >
                <Icon name={t.icon} size={24} />
                <span>{t.name}</span>
                <b>
                  {t.n}/{t.of}
                </b>
                {t.id === "stickers" && tab !== t.id && fresh.length > 0 && (
                  <span class="cd-badge">{fresh.length}</span>
                )}
              </button>
            ))}
          </div>
          {next && tab !== "guests" && (
            <NextFriend goal={next} onOpen={() => setWanted(next)} />
          )}
        </div>
        {tab === "friends" ? (
          <FriendGrid profile={profile} onOpen={open} />
        ) : tab === "guests" ? (
          <GuestBook profile={profile} />
        ) : (
          <StickerBook store={store} profile={profile} onOpen={setDetail} />
        )}
      </div>
      {detail && (
        <StickerDetails
          store={store}
          profile={profile}
          what={detail}
          onClose={() => setDetail(null)}
        />
      )}
      {wanted && (
        <MissingFriend
          store={store}
          goal={wanted}
          onClose={() => setWanted(null)}
        />
      )}
    </div>
  );
}
