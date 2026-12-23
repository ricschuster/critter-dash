/**
 * "New sticker!". On the results it is one of the prizes. Anywhere else it is a
 * message for a moment, where it covers nothing; without such a place it waits.
 * Taps go through it. It also waits while a race, a training run or a window is
 * on screen.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { play } from "../audio/effects";
import {
  ALBUM_PAGES,
  findGoal,
  type Goal,
  goalCoins,
  pageProgress,
} from "../core/album";
import type { Profile } from "../core/profile";
import { Coin } from "../ui/kit";
import { StickerPic } from "./StickerPic";
import type { GameStore } from "./store";
import { type Box, clashes, freePlace, takenPlaces } from "./toastPlace";

const SHOW_MS = 3400;
const LOOK_MS = 300;
/** More than this many share their pictures. */
const MOST_PICTURES = 3;
const BUSY =
  ".cd-modal, .cd-party, .cd-curtain, .tr-hud, .cd-race, .cd-ending, .cd-results";

/** The new stickers, each time only once. */
export const takeGoals = (store: GameStore): Goal[] =>
  store.takeNews().flatMap((goal) => findGoal(goal) ?? []);

function News({ goals, profile }: { goals: Goal[]; profile: Profile }) {
  const full = ALBUM_PAGES.some(({ id }) => {
    const { have, of } = pageProgress(profile, id);
    return have === of && goals.some((g) => g.page === id);
  });
  return (
    <>
      <span class="cd-toast-pics">
        {goals.slice(0, MOST_PICTURES).map((g) => (
          <StickerPic key={g.id} goal={g} have />
        ))}
      </span>
      <span class="cd-toast-words">
        <b>
          {full
            ? "Full page!"
            : goals.length > 1
              ? `${goals.length} new stickers!`
              : "New sticker!"}
        </b>
        {goals.length === 1 && <span>{goals[0]?.words}</span>}
      </span>
      <span class="cd-gain">
        <Coin size={26} />+{goalCoins(goals.map((g) => g.id))}
      </span>
    </>
  );
}

/** Among the prizes of a race, where it stays. */
export function StickerNote(p: { goals: Goal[]; profile: Profile }) {
  return (
    <div class="cd-sticker-note" role="status">
      <News {...p} />
    </div>
  );
}

export function StickerToast({ store }: { store: GameStore }) {
  const [shown, setShown] = useState<Goal[]>([]);
  const [at, setAt] = useState<Box | null>(null);
  const me = useRef<HTMLDivElement>(null);
  const waiting = store.hasNews && shown.length === 0;
  useEffect(() => {
    if (!waiting) return;
    const id = setInterval(() => {
      if (!document.querySelector(BUSY)) setShown(takeGoals(store));
    }, LOOK_MS);
    return () => clearInterval(id);
  }, [store, waiting]);

  // Looks for a place, and again whenever something comes up under it.
  useLayoutEffect(() => {
    if (shown.length === 0) return;
    const look = () => {
      const toast = me.current;
      const app = toast?.parentElement;
      if (!toast || !app) return;
      if (document.querySelector(BUSY)) return setAt(null);
      const taken = takenPlaces(app);
      const { offsetWidth: w, offsetHeight: h } = toast;
      // Offsets are in the toast's own pixels, before its zoom.
      const zoom = Number(getComputedStyle(toast).zoom) || 1;
      const size = { w: w * zoom, h: h * zoom };
      setAt((was) =>
        was && !taken.some((t) => clashes(was, t))
          ? was
          : freePlace(
              size,
              {
                left: 8,
                top: 8,
                right: app.clientWidth - 8,
                bottom: app.clientHeight - 8,
              },
              taken,
            ),
      );
    };
    look();
    const id = setInterval(look, LOOK_MS);
    return () => clearInterval(id);
  }, [shown]);
  const placed = at !== null;
  useEffect(() => {
    if (!placed) return;
    play("reveal");
    const id = setTimeout(() => {
      setShown([]);
      setAt(null);
    }, SHOW_MS);
    return () => clearTimeout(id);
  }, [placed]);

  const { profile } = store;
  // Not to whoever plays next.
  useEffect(() => () => setShown([]), [profile?.id]);
  if (shown.length === 0 || !profile || store.screen.id === "race") return null;
  return (
    <div
      class={`cd-toast${at ? " on" : ""}`}
      role="status"
      key={shown[0]?.id}
      ref={me}
      style={at ? { "--x": `${at.left}px`, "--y": `${at.top}px` } : undefined}
    >
      <News goals={shown} profile={profile} />
    </div>
  );
}
