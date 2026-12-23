/** The sticker album: five pages of eight goals, and who comes for them. */
import { useEffect, useState } from "preact/hooks";
import {
  ALBUM_PAGES,
  type FriendProgress,
  friendProgress,
  GOALS,
  type Goal,
  goalProgress,
  hasSticker,
  markPageSeen,
  type PageId,
  pageGoals,
  pageProgress,
} from "../../core/album";
import { colourHex, findColour, findHat } from "../../core/cosmetics";
import { findSpecies } from "../../core/critters";
import { activeOwned, findOwned, type Profile } from "../../core/profile";
import { wear } from "../../core/shop";
import {
  Button,
  Card,
  Coin,
  CritterFace,
  HatPic,
  Icon,
  type IconName,
  TopBar,
} from "../../ui/kit";
import { StickerPic } from "../StickerPic";
import type { GameStore } from "../store";
import type { ScreenProps } from "./index";

const PAGE_ICONS: Record<PageId, IconName> = {
  racing: "flag",
  training: "train",
  collecting: "box",
  friends: "heart",
  silly: "laugh",
};

/** The first page with something new on it, or else the first not full. */
function firstPage(p: Profile): PageId {
  const pages = ALBUM_PAGES.map(({ id }) => ({ id, ...pageProgress(p, id) }));
  const page =
    pages.find((x) => x.fresh > 0) ?? pages.find((x) => x.have < x.of);
  return (page ?? pages[0])?.id ?? "racing";
}

export function Album({ store, profile }: ScreenProps<"album">) {
  const [page, setPage] = useState(() => firstPage(profile));
  /** New when the page was opened: they stay marked while it is open. */
  const [fresh, setFresh] = useState(profile.album.fresh);
  useEffect(() => store.update((p) => markPageSeen(p, page)), [store, page]);
  const open = (id: PageId) => {
    setFresh(profile.album.fresh);
    setPage(id);
  };
  return (
    <div class={`cd-screen cd-album p-${page}`}>
      <TopBar
        title={`Album ${profile.album.earned.length}/${GOALS.length}`}
        coins={profile.coins}
        onBack={() => store.back()}
      />
      <div class="cd-album-body">
        <Card class="cd-album-friends">
          {friendProgress(profile).map((f) => (
            <Milestone key={f.speciesId} profile={profile} friend={f} />
          ))}
        </Card>
        <div class="cd-album-book">
          <div class="cd-album-tabs" role="tablist">
            {ALBUM_PAGES.map(({ id, name }) => {
              const { have, of, fresh: news } = pageProgress(profile, id);
              return (
                <button
                  type="button"
                  role="tab"
                  key={id}
                  data-sound="select"
                  class={`p-${id}${id === page ? " on" : ""}`}
                  aria-label={`${name}, ${have} of ${of}`}
                  aria-selected={id === page}
                  onClick={() => open(id)}
                >
                  <Icon name={PAGE_ICONS[id]} size={24} />
                  <span>
                    {have === of ? <Icon name="tick" size={16} /> : have}
                  </span>
                  {news > 0 && id !== page && (
                    <span class="cd-badge">{news}</span>
                  )}
                </button>
              );
            })}
          </div>
          <div class="cd-album-page">
            <ul class="cd-album-slots" key={page}>
              {pageGoals(page).map((g) => (
                <Slot
                  key={g.id}
                  profile={profile}
                  goal={g}
                  fresh={fresh.includes(g.id)}
                />
              ))}
            </ul>
            <PageReward store={store} profile={profile} page={page} />
          </div>
        </div>
      </div>
    </div>
  );
}

function Slot(p: { profile: Profile; goal: Goal; fresh: boolean }) {
  const { goal } = p;
  const have = hasSticker(p.profile, goal.id);
  const at = goalProgress(p.profile, goal);
  return (
    <li
      class={`cd-slot${have ? " have" : ""}${p.fresh ? " fresh" : ""}`}
      data-goal={goal.id}
    >
      <StickerPic goal={goal} have={have} />
      <span class="cd-slot-words">
        <b>{goal.words}</b>
        {have ? (
          <span class="cd-slot-done">
            <Icon name="tick" size={14} /> Got it!
          </span>
        ) : (
          <span class="cd-slot-way">
            <span class="cd-slot-bar">
              <i style={{ width: `${(100 * at) / goal.target}%` }} />
              <small>{goal.target < 1000 ? `${at}/${goal.target}` : at}</small>
            </span>
            <span class="cd-slot-coins">
              <Coin size={17} />
              {goal.coins}
            </span>
          </span>
        )}
      </span>
      {p.fresh && <span class="cd-new-mark">New</span>}
    </li>
  );
}

/** The hat or colour for the full page: a shadow until then. */
function PageReward(p: { store: GameStore; profile: Profile; page: PageId }) {
  const { profile, page } = p;
  const info = ALBUM_PAGES.find((x) => x.id === page);
  if (!info) return null;
  const { have, of } = pageProgress(profile, page);
  const id = info.reward;
  const mine = activeOwned(profile);
  const won = profile.cosmetics.includes(id);
  const worn = mine.hat === id || mine.colour === id;
  return (
    <div class={`cd-page-reward${won ? " won" : ""}`}>
      <span class="cd-page-reward-pic">
        {findHat(id) ? (
          <HatPic id={id} />
        ) : (
          <CritterFace
            speciesId={mine.speciesId}
            colour={colourHex(mine.speciesId, id)}
          />
        )}
      </span>
      <span class="cd-page-reward-words">
        <b>{findHat(id)?.name ?? `${findColour(id)?.name} colour`}</b>
        <span>
          {won ? "Full page! It is yours" : `For a full page: ${have} of ${of}`}
        </span>
      </span>
      {won && (
        <Button
          tone="green"
          icon="tick"
          disabled={worn}
          onClick={() => p.store.update((q) => wear(q, mine.speciesId, id))}
        >
          {worn ? "On" : "Wear"}
        </Button>
      )}
    </div>
  );
}

/** A friend who comes for stickers or stars: a shadow until then. */
function Milestone(p: { profile: Profile; friend: FriendProgress }) {
  const { speciesId, source, count, have, known, owned } = p.friend;
  const name = owned
    ? (findOwned(p.profile, speciesId)?.name ?? "")
    : (findSpecies(speciesId)?.name ?? "A new friend");
  const at = Math.min(have, count);
  return (
    <span
      class={`cd-milestone${owned ? " won" : ""}`}
      role="img"
      aria-label={
        owned ? `${name} is here` : `A new friend at ${count} ${source}: ${at}`
      }
    >
      <span class="cd-milestone-face">
        {known ? <CritterFace speciesId={speciesId} /> : <b>?</b>}
      </span>
      {owned ? (
        <b>{name}</b>
      ) : (
        <b>
          <Icon name={source === "stars" ? "star" : "album"} size={16} />
          {at}/{count}
        </b>
      )}
    </span>
  );
}
