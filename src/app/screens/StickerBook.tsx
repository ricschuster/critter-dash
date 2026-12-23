/**
 * The sticker book: five pages of eight stickers round the prize of the page.
 * New ones are stuck in one by one as the page opens.
 */
import { useEffect, useRef, useState } from "preact/hooks";
import { play } from "../../audio/effects";
import {
  ALBUM_PAGES,
  type Goal,
  goalProgress,
  hasSticker,
  markPageSeen,
  type PageId,
  pageGoals,
  pageProgress,
} from "../../core/album";
import { colourHex, findColour, findHat } from "../../core/cosmetics";
import { activeOwned, type Profile } from "../../core/profile";
import { wear } from "../../core/shop";
import {
  Button,
  Coin,
  Confetti,
  CritterFace,
  HatPic,
  Icon,
  type IconName,
  Modal,
} from "../../ui/kit";
import { isCalm } from "../../view/calm";
import { Sparks } from "../GadgetSheet";
import { StickerPic } from "../StickerPic";
import type { GameStore } from "../store";
import { useBack } from "../useBack";

const PAGE_ICONS: Record<PageId, IconName> = {
  racing: "flag",
  training: "train",
  collecting: "box",
  friends: "heart",
  silly: "laugh",
};

/** Before the first sticker, and from one to the next (ms). */
const FIRST_MS = 500;
const NEXT_MS = 760;
/** With this many the rest goes in faster. */
const MANY = 3;
const FAST_MS = 420;
/** When a sticker is pressed down, from its start (ms); as in album.css. */
const PRESS_MS = 640;
const PARTY_MS = 3200;

/** The first page with something new on it, or else the first not full. */
export function firstPage(p: Profile): PageId {
  const pages = ALBUM_PAGES.map(({ id }) => ({ id, ...pageProgress(p, id) }));
  const page =
    pages.find((x) => x.fresh > 0) ?? pages.find((x) => x.have < x.of);
  return (page ?? pages[0])?.id ?? "racing";
}

/** What a tap in the book opens. */
export type StickerDetail = { goal: Goal } | { prize: PageId };

export function StickerBook({
  store,
  profile,
  onOpen,
}: {
  store: GameStore;
  profile: Profile;
  onOpen: (what: StickerDetail) => void;
}) {
  const [page, setPage] = useState(() => firstPage(profile));
  /** New when the page was opened: they stay marked while it is open. */
  const [fresh, setFresh] = useState(profile.album.fresh);
  useEffect(() => store.update((p) => markPageSeen(p, page)), [store, page]);
  const open = (id: PageId) => {
    if (id === page) return;
    setFresh(profile.album.fresh);
    setPage(id);
  };
  return (
    <div class={`cd-album-book p-${page}`}>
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
              <span>{have === of ? <Icon name="tick" size={16} /> : have}</span>
              {news > 0 && id !== page && <span class="cd-badge">{news}</span>}
            </button>
          );
        })}
      </div>
      <Page
        key={page}
        profile={profile}
        page={page}
        fresh={fresh}
        onOpen={onOpen}
      />
    </div>
  );
}

function Page(p: {
  profile: Profile;
  page: PageId;
  fresh: readonly string[];
  onOpen: (what: StickerDetail) => void;
}) {
  const { profile, page } = p;
  const goals = pageGoals(page);
  const [news] = useState(() =>
    goals.filter((g) => p.fresh.includes(g.id)).map((g) => g.id),
  );
  /** How many of the new ones have been taken off their sheet. */
  const [taken, setTaken] = useState(() => (isCalm() ? news.length : 0));
  const [party, setParty] = useState(false);
  const { have, of } = pageProgress(profile, page);
  const full = have === of;
  /** The last sticker of the page is among the new ones. */
  const filled = full && news.length > 0;
  const celebrated = useRef(false);
  useEffect(() => {
    if (taken < news.length) {
      const fast = news.length > MANY && taken >= MANY - 1;
      const id = setTimeout(
        () => {
          setTaken(taken + 1);
          play("swap", { gain: 0.6 });
          play("equip", {
            delay: PRESS_MS / 1000,
            semitones: Math.min(7, taken),
          });
        },
        taken === 0 ? FIRST_MS : fast ? FAST_MS : NEXT_MS,
      );
      return () => clearTimeout(id);
    }
    if (!filled || celebrated.current) return;
    const id = setTimeout(
      () => {
        celebrated.current = true;
        setParty(true);
        play("reveal-rare");
        play("cheer", { delay: 0.3 });
      },
      isCalm() ? 0 : PRESS_MS + 350,
    );
    return () => clearTimeout(id);
  }, [taken]);
  useEffect(() => {
    if (!party) return;
    const id = setTimeout(() => setParty(false), PARTY_MS);
    return () => clearTimeout(id);
  }, [party]);
  const waiting = filled && !party && !celebrated.current;
  const slots = goals.map((goal) => {
    const nth = news.indexOf(goal.id);
    return (
      <Slot
        key={goal.id}
        profile={profile}
        goal={goal}
        state={
          nth < 0
            ? "still"
            : nth >= taken
              ? "waits"
              : isCalm()
                ? "new"
                : "new stuck"
        }
        onOpen={() => p.onOpen({ goal })}
      />
    );
  });
  slots.splice(
    4,
    0,
    <PrizeSlot
      key="prize"
      profile={profile}
      page={page}
      won={full && !waiting}
      party={party}
      onOpen={() => p.onOpen({ prize: page })}
    />,
  );
  return (
    <div class="cd-album-page">
      <ul class="cd-album-slots">{slots}</ul>
      {party && (
        <>
          <b class="cd-full-page" role="status">
            Full page!
          </b>
          <Confetti />
        </>
      )}
    </div>
  );
}

function GoalBar({ goal, at }: { goal: Goal; at: number }) {
  return (
    <span class="cd-slot-bar">
      <i style={{ width: `${(100 * at) / goal.target}%` }} />
      <small>{goal.target < 1000 ? `${at}/${goal.target}` : at}</small>
    </span>
  );
}

function Slot(p: {
  profile: Profile;
  goal: Goal;
  /** "waits" is new but still on its sheet, "stuck" goes in now. */
  state: "still" | "waits" | "new" | "new stuck";
  onOpen: () => void;
}) {
  const { goal, state } = p;
  const mine = hasSticker(p.profile, goal.id);
  const have = mine && state !== "waits";
  const at = goalProgress(p.profile, goal);
  return (
    <li class={`cd-slot ${state}${have ? " have" : ""}`} data-goal={goal.id}>
      <button
        type="button"
        aria-label={`${goal.words}: ${mine ? "got it" : `${at} of ${goal.target}`}`}
        onClick={p.onOpen}
      >
        <span class="cd-slot-pic">
          {state === "new stuck" && <StickerPic goal={goal} have={false} />}
          <span class="cd-peel">
            <StickerPic goal={goal} have={have} />
            {state === "new stuck" && <i class="cd-curl" />}
          </span>
        </span>
        {!mine && <GoalBar goal={goal} at={at} />}
      </button>
      {state.startsWith("new") && <span class="cd-new-mark">New</span>}
    </li>
  );
}

export function StickerDetails(p: {
  store: GameStore;
  profile: Profile;
  what: StickerDetail;
  onClose: () => void;
}) {
  const { what, ...rest } = p;
  return "goal" in what ? (
    <StickerWindow {...rest} goal={what.goal} />
  ) : (
    <PrizeWindow {...rest} page={what.prize} />
  );
}

function StickerWindow(p: {
  store: GameStore;
  profile: Profile;
  goal: Goal;
  onClose: () => void;
}) {
  const { goal } = p;
  const have = hasSticker(p.profile, goal.id);
  useBack(p.store, p.onClose);
  return (
    <Modal label={goal.words}>
      <div class="cd-sheet cd-sticker-sheet">
        <Button
          size="round"
          icon="close"
          label="Close"
          class="cd-sheet-close"
          onClick={p.onClose}
        />
        <StickerPic goal={goal} have={have} />
        <h2>{goal.words}</h2>
        {have ? (
          <span class="cd-slot-done">
            <Icon name="tick" size={24} /> Got it!
          </span>
        ) : (
          <span class="cd-slot-way">
            <GoalBar goal={goal} at={goalProgress(p.profile, goal)} />
            <span class="cd-slot-coins">
              <Coin size={28} />
              {goal.coins}
            </span>
          </span>
        )}
      </div>
    </Modal>
  );
}

function PrizePic({ profile, id }: { profile: Profile; id: string }) {
  const mine = activeOwned(profile);
  return findHat(id) ? (
    <HatPic id={id} />
  ) : (
    <CritterFace
      speciesId={mine.speciesId}
      colour={colourHex(mine.speciesId, id)}
    />
  );
}

const prizeOf = (page: PageId): string =>
  ALBUM_PAGES.find((x) => x.id === page)?.reward ?? "";

const prizeName = (id: string): string =>
  findHat(id)?.name ?? `${findColour(id)?.name} colour`;

/** The hat or colour for the full page, in the middle of it. */
function PrizeSlot(p: {
  profile: Profile;
  page: PageId;
  won: boolean;
  party: boolean;
  onOpen: () => void;
}) {
  const id = prizeOf(p.page);
  const { have, of } = pageProgress(p.profile, p.page);
  return (
    <li class={`cd-slot prize${p.won ? " won" : ""}${p.party ? " party" : ""}`}>
      <button
        type="button"
        aria-label={`Prize: ${prizeName(id)}, ${p.won ? "yours" : `for a full page, ${have} of ${of}`}`}
        onClick={p.onOpen}
      >
        <span class="cd-slot-pic">
          <PrizePic profile={p.profile} id={id} />
          {p.party && <Sparks />}
        </span>
        <span class="cd-prize-count">
          {p.won ? (
            <Icon name="tick" size={18} />
          ) : (
            <>
              <Icon name="lock" size={14} /> {have}/{of}
            </>
          )}
        </span>
      </button>
    </li>
  );
}

function PrizeWindow(p: {
  store: GameStore;
  profile: Profile;
  page: PageId;
  onClose: () => void;
}) {
  const { profile, page } = p;
  const id = prizeOf(page);
  const { have, of } = pageProgress(profile, page);
  const mine = activeOwned(profile);
  const won = profile.cosmetics.includes(id);
  const worn = mine.hat === id || mine.colour === id;
  useBack(p.store, p.onClose);
  return (
    <Modal label={prizeName(id)}>
      <div class="cd-sheet cd-prize-sheet">
        <Button
          size="round"
          icon="close"
          label="Close"
          class="cd-sheet-close"
          onClick={p.onClose}
        />
        <span class="cd-sheet-pic">
          {won ? (
            <CritterFace
              speciesId={mine.speciesId}
              colour={colourHex(mine.speciesId, findHat(id) ? mine.colour : id)}
              hat={findHat(id) ? id : mine.hat}
              wear={mine.wear}
            />
          ) : (
            <PrizePic profile={profile} id={id} />
          )}
        </span>
        <h2>{prizeName(id)}</h2>
        <p>{won ? "Full page! It is yours" : "Fill the page to win it"}</p>
        {won ? (
          <Button
            tone="green"
            size="big"
            icon="tick"
            class="cd-sheet-act"
            disabled={worn}
            sound="equip"
            onClick={() => p.store.update((q) => wear(q, mine.speciesId, id))}
          >
            {worn ? "On" : "Wear"}
          </Button>
        ) : (
          <span class="cd-slot-bar">
            <i style={{ width: `${(100 * have) / of}%` }} />
            <small>
              {have}/{of}
            </small>
          </span>
        )}
      </div>
    </Modal>
  );
}
