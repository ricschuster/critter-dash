/** Pieces shared by the screens of the race modes (styles in modes.css). */
import { findSpecies } from "../core/critters";
import {
  type Medal,
  type MedalSummary,
  prizeProgress,
  STREAK_BOX_EVERY,
} from "../core/modes";
import { findOwned, type Profile } from "../core/profile";
import { Card, CritterFace, GadgetPic, Icon, TerrainBadge } from "../ui/kit";
import { BoxBadge } from "./eventParts";
import type { GadgetCard } from "./gadgetChoice";
import { MEDAL_NAMES } from "./nextUp";

const METAL: Record<Medal, readonly [face: string, edge: string]> = {
  0: ["#efe3cb", "#cfc0a3"],
  1: ["#e2a06a", "#a9652f"],
  2: ["#dbe3ee", "#8e9db3"],
  3: ["#ffd23f", "#d99408"],
};

/** A medal on its ribbon, with the place on it; an empty one is a socket. */
export function MedalPic(p: { medal: Medal; size: number }) {
  const [face, edge] = METAL[p.medal];
  const won = p.medal > 0;
  return (
    <svg
      class={`cd-medal m${p.medal}`}
      viewBox="0 0 24 24"
      width={p.size}
      height={p.size}
      role="img"
      aria-label={MEDAL_NAMES[p.medal]}
    >
      {won && (
        <>
          <path d="M5.5 1h5l3.5 8h-5z" fill="#ff7a59" />
          <path d="M18.5 1h-5l-3.5 8h5z" fill="#37a9f5" />
        </>
      )}
      <circle cx="12" cy="15" r="8.5" fill={edge} />
      <circle cx="12" cy="14.5" r="7" fill={face} />
      {won && (
        <path
          d="M7.3 14a4.7 4.7 0 0 1 3.7-4.2"
          fill="none"
          stroke="#fff"
          stroke-width="1.5"
          stroke-linecap="round"
          opacity=".8"
        />
      )}
      {won && (
        <text x="12" y="18" class="num">
          {4 - p.medal}
        </text>
      )}
    </svg>
  );
}

/** How many of each medal, best first. */
export function MedalCount({ medals }: { medals: MedalSummary }) {
  return (
    <span class="cd-medal-count">
      {(
        [
          [3, medals.gold],
          [2, medals.silver],
          [1, medals.bronze],
        ] as const
      ).map(([medal, n]) => (
        <span key={medal} class={n === 0 ? "none" : ""}>
          <MedalPic medal={medal} size={26} />
          {n}
        </span>
      ))}
    </span>
  );
}

/** The friend that golds win: a shadow until then. */
export function PrizeCard(p: { profile: Profile; mode: "trail" | "relay" }) {
  const prize = prizeProgress(p.profile, p.mode);
  const { speciesId, golds, needed, owned } = prize;
  const friend = findOwned(p.profile, speciesId);
  return (
    <Card class={`cd-prize-card-row${owned ? " won" : ""}`}>
      <span class="cd-prize-face">
        <CritterFace speciesId={speciesId} />
      </span>
      <span class="cd-prize-words">
        <b>
          {owned
            ? `${friend?.name ?? findSpecies(speciesId)?.name} is here!`
            : "Who is it?"}
        </b>
        <span
          class="cd-prize-golds"
          role="img"
          aria-label={`${Math.min(golds, needed)} of ${needed} golds`}
        >
          {Array.from({ length: needed }, (_, i) => (
            <MedalPic key={i} medal={i < golds || owned ? 3 : 0} size={22} />
          ))}
        </span>
        {!owned && (
          <small>
            {golds} of {needed} golds
          </small>
        )}
      </span>
    </Card>
  );
}

/** The wild streak: its length, and the flames that lead to the next box. */
export function StreakRow({
  streak,
  best,
  fresh = false,
}: {
  streak: number;
  best: number;
  /** Just raced: a full row shows as full, and the last flame pops. */
  fresh?: boolean;
}) {
  const rest = streak % STREAK_BOX_EVERY;
  const lit = fresh && streak > 0 && rest === 0 ? STREAK_BOX_EVERY : rest;
  const left = STREAK_BOX_EVERY - lit;
  return (
    <div
      class="cd-streak"
      role="img"
      aria-label={`Streak ${streak}, best ${best}, ${left} more for a box`}
    >
      <span class="cd-streak-now">
        Streak <b>{streak}</b>
        {best > 0 && <small>Best {best}</small>}
      </span>
      <span class="cd-streak-way">
        {Array.from({ length: STREAK_BOX_EVERY }, (_, i) => (
          <span
            key={i}
            class={`cd-flame${i < lit ? " lit" : ""}${fresh && i === lit - 1 ? " pop" : ""}`}
          >
            <Icon name="flame" size={30} />
          </span>
        ))}
        <span class={`cd-streak-box${left === 0 ? " won" : ""}`}>
          <BoxBadge kind="surprise" size={34} />
        </span>
      </span>
    </div>
  );
}

/** The gadget cards of a setup, best matches first. */
export function GadgetList(p: {
  cards: readonly GadgetCard[];
  picked: string;
  onPick: (id: string) => void;
}) {
  return (
    <div class={`cd-gadget-list${p.cards.length <= 4 ? " few" : ""}`}>
      {p.cards.map(({ gadget, level, good }) => (
        <button
          type="button"
          key={gadget.id}
          class={`cd-gadget tier-${gadget.tier}${gadget.id === p.picked ? " on" : ""}${good ? " good" : ""}`}
          data-sound="select"
          aria-pressed={gadget.id === p.picked}
          onClick={() => p.onPick(gadget.id)}
        >
          <span class="cd-gadget-pic">
            <GadgetPic id={gadget.id} />
          </span>
          <b>{gadget.name}</b>
          <span class="cd-gadget-facts">
            {gadget.terrains.map((t) => (
              <TerrainBadge key={t} terrain={t} size={22} />
            ))}
            +{Math.round(gadget.boost * 100)}%
          </span>
          {level > 1 && <span class="cd-level">{level}</span>}
          {good && (
            <span class="cd-good">
              <Icon name="tick" size={12} /> Good match
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
