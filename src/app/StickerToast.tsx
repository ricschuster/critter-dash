/**
 * "New sticker!", for a moment over the top bar. Taps go through it, and it
 * waits while a race, a training run or a window is on screen.
 */
import { useEffect, useState } from "preact/hooks";
import { play } from "../audio/effects";
import {
  ALBUM_PAGES,
  findGoal,
  type Goal,
  goalCoins,
  pageProgress,
} from "../core/album";
import { Coin } from "../ui/kit";
import { StickerPic } from "./StickerPic";
import type { GameStore } from "./store";

const SHOW_MS = 3400;
const LOOK_MS = 300;
/** More than this many share their pictures. */
const MOST_PICTURES = 3;
const BUSY = ".cd-modal, .cd-party, .cd-curtain, .tr-hud, .cd-race, .cd-ending";

export function StickerToast({ store }: { store: GameStore }) {
  const [shown, setShown] = useState<Goal[]>([]);
  const waiting = store.hasNews && shown.length === 0;
  useEffect(() => {
    if (!waiting) return;
    const id = setInterval(() => {
      if (document.querySelector(BUSY)) return;
      const news = store.takeNews().flatMap((goal) => findGoal(goal) ?? []);
      if (news.length > 0) play("reveal");
      setShown(news);
    }, LOOK_MS);
    return () => clearInterval(id);
  }, [store, waiting]);
  useEffect(() => {
    if (shown.length === 0) return;
    const id = setTimeout(() => setShown([]), SHOW_MS);
    return () => clearTimeout(id);
  }, [shown]);
  const [first] = shown;
  const { profile } = store;
  if (!first || !profile || store.screen.id === "race") return null;
  const coins = goalCoins(shown.map((g) => g.id));
  const full = ALBUM_PAGES.some(({ id }) => {
    const { have, of } = pageProgress(profile, id);
    return have === of && shown.some((g) => g.page === id);
  });
  return (
    <div class="cd-toast" role="status" key={first.id}>
      <span class="cd-toast-pics">
        {shown.slice(0, MOST_PICTURES).map((g) => (
          <StickerPic key={g.id} goal={g} have />
        ))}
      </span>
      <span class="cd-toast-words">
        <b>
          {full
            ? "Full page!"
            : shown.length > 1
              ? `${shown.length} new stickers!`
              : "New sticker!"}
        </b>
        {shown.length === 1 && <span>{first.words}</span>}
      </span>
      <span class="cd-gain">
        <Coin size={26} />+{coins}
      </span>
    </div>
  );
}
