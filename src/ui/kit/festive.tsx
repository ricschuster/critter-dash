/** Tokens and presents of a festival, on any screen (styles in festive.css). */
import type { ComponentChildren } from "preact";
import { BOX_NAMES } from "../../core/boxKinds";
import { findWearable } from "../../core/cosmetics";
import { findSpecies } from "../../core/critters";
import type { FestivalGain, GivenPresent } from "../../core/festival";
import { findHabitatItem } from "../../core/habitat";
import { type FestivalId, findFestival, type Gift } from "../../core/season";
import { Coin } from "./icons";
import { BoxPic, CritterFace, ItemPic, WearPic } from "./portraits";
import "./festive.css";

const ARMS = [0, 60, 120, 180, 240, 300];

const TOKENS: Record<FestivalId, ComponentChildren> = {
  winter: (
    <>
      <circle cx="12" cy="12.6" r="10.8" fill="#1f78c9" />
      <circle cx="12" cy="11.6" r="10.6" fill="#4fb4f5" />
      <g fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round">
        {ARMS.map((a) => (
          <path
            key={a}
            d="M12 11.6V3.9M9.7 5.2 12 7.5l2.3-2.3"
            transform={`rotate(${a} 12 11.6)`}
          />
        ))}
      </g>
    </>
  ),
  spring: (
    <>
      <path
        d="M12 1.2c4.5 0 8.3 6.7 8.3 12.3 0 5.4-3.5 9.3-8.3 9.3s-8.3-3.9-8.3-9.3C3.7 7.9 7.5 1.2 12 1.2z"
        fill="#ff86bd"
        stroke="#cf4f8f"
        stroke-width="1.4"
      />
      <path
        d="m4.3 11.3 2.6-2.3 2.6 2.3L12 9l2.5 2.3L17.1 9l2.6 2.3.5 3.4-3.1-2.3-2.6 2.3-2.5-2.3-2.5 2.3-2.6-2.3-3.1 2.3z"
        fill="#fff3a0"
      />
      <g fill="#8fe0f5">
        <circle cx="8" cy="18" r="1.5" />
        <circle cx="12" cy="19" r="1.5" />
        <circle cx="16" cy="18" r="1.5" />
        <circle cx="10" cy="5.5" r="1.2" />
        <circle cx="14" cy="5.5" r="1.2" />
      </g>
    </>
  ),
  summer: (
    <>
      <path
        d="M8.5 18.5h7l1.5 3.7H7z"
        fill="#ff9a76"
        stroke="#d1603f"
        stroke-width="1.4"
        stroke-linejoin="round"
      />
      <path
        d="M12 20C6.5 19 1.5 14.5 1.5 9.5c1.2-1.7 2.7-1.8 3.8-1 .2-2.5 1.7-4 3.6-3.8C9.7 2.5 11 1.9 12 1.9s2.3.6 3.1 2.8c1.9-.2 3.4 1.3 3.6 3.8 1.1-.8 2.6-.7 3.8 1C22.5 14.5 17.5 19 12 20z"
        fill="#ffb59a"
        stroke="#d1603f"
        stroke-width="1.4"
        stroke-linejoin="round"
      />
      <path
        d="M12 18.5V5.5M10.5 18 7.8 7.5M13.5 18l2.7-10.5M9 17 4.5 11M15 17l4.5-6"
        fill="none"
        stroke="#e87d5b"
        stroke-width="1.5"
        stroke-linecap="round"
      />
    </>
  ),
  lantern: (
    <>
      <path
        d="M11.5 7c-.4-2.5.3-4.3 2.6-5.2"
        fill="none"
        stroke="#4c9a3a"
        stroke-width="3"
        stroke-linecap="round"
      />
      <g fill="#ff9226" stroke="#c95f0a" stroke-width="1.4">
        <ellipse cx="6.8" cy="14.2" rx="5.3" ry="7.3" />
        <ellipse cx="17.2" cy="14.2" rx="5.3" ry="7.3" />
        <ellipse cx="12" cy="14.2" rx="4.8" ry="8" fill="#ffab45" />
      </g>
    </>
  ),
};

/** What is collected in a festival. */
export function TokenPic(p: { festival: FestivalId; size?: number }) {
  const size = p.size ?? 24;
  return (
    <svg
      class="cd-token"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden="true"
    >
      {TOKENS[p.festival]}
    </svg>
  );
}

/** "1 snowflake", "3 snowflakes". */
export function tokenWords(id: FestivalId, n: number): string {
  const { many } = findFestival(id).token;
  return `${n} ${n === 1 ? many.replace(/s$/, "") : many}`;
}

export function giftName(gift: Gift): string {
  switch (gift.kind) {
    case "wear":
      return findWearable(gift.id)?.name ?? "";
    case "item":
      return findHabitatItem(gift.id)?.name ?? "";
    case "friend":
      return findSpecies(gift.speciesId)?.name ?? "";
    case "box":
      return BOX_NAMES[gift.box];
    case "coins":
      return `${gift.coins} coins`;
  }
}

/** A present as it is, as large as its place. */
export function GiftPic(p: { gift: Gift; festival: FestivalId }) {
  const { gift } = p;
  switch (gift.kind) {
    case "wear":
      return <WearPic id={gift.id} />;
    case "item":
      return <ItemPic id={gift.id} />;
    case "friend":
      return <CritterFace speciesId={gift.speciesId} />;
    case "box":
      return <BoxPic kind={gift.box} festival={p.festival} />;
    case "coins":
      return (
        <span class="cd-pic cd-gift-coins">
          <Coin size={48} />
        </span>
      );
  }
}

/** How far it is to the next present, with the count on it. */
export function TokenBar(p: { have: number; need: number }) {
  return (
    <span class="cd-token-bar">
      <i style={{ width: `${(100 * p.have) / p.need}%` }} />
      <small>
        {p.have}/{p.need}
      </small>
    </span>
  );
}

/** The tokens of a race or a run, and the present they lead to, in one line. */
export function TokenLine({ gain }: { gain: FestivalGain }) {
  const { id, tokens, total, next } = gain;
  return (
    <div
      class="cd-token-line"
      role="img"
      aria-label={`${tokenWords(id, tokens)} won. ${next.left} more for a present`}
    >
      <TokenPic festival={id} size={30} />
      <b>+{tokens}</b>
      <TokenBar have={total} need={next.tokens} />
      <span class="cd-token-next">
        <GiftPic gift={next.gift} festival={id} />
      </span>
    </div>
  );
}

const PRESENT_WORDS = {
  new: "A present!",
  friend: "A new friend!",
  double: "You have it. Coins!",
};

/** A present that was just reached. */
export function PresentCard(p: {
  present: GivenPresent;
  festival: FestivalId;
  /** Whose it is, where several play. */
  who?: string | undefined;
}) {
  const { gift, got, coins } = p.present;
  const now: Gift = coins > 0 ? { kind: "coins", coins } : gift;
  const words =
    got === "double"
      ? PRESENT_WORDS.double
      : PRESENT_WORDS[gift.kind === "friend" ? "friend" : "new"];
  return (
    <div class="cd-present-card" role="status">
      <span class="cd-present-pic">
        <GiftPic gift={now} festival={p.festival} />
      </span>
      <span class="cd-present-words">
        <small>{p.who ? `${p.who}: ${words}` : words}</small>
        <b>{giftName(now)}</b>
      </span>
      <TokenPic festival={p.festival} size={34} />
    </div>
  );
}

/** One card for each present; a friend this version lacks is not one yet. */
export function PresentCards(p: { gain: FestivalGain; who?: string }) {
  return (
    <>
      {p.gain.presents
        .filter((x) => x.got !== "later")
        .map((x) => (
          <PresentCard
            key={x.tokens}
            present={x}
            festival={p.gain.id}
            who={p.who}
          />
        ))}
    </>
  );
}
