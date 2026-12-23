/** The UI kit: every screen is built from these (styles in kit.css). */
import type { ComponentChildren } from "preact";
import { useEffect, useState } from "preact/hooks";
import type { EffectId } from "../../audio/ids";
import type { Terrain } from "../../core/types";
import { TerrainIcon } from "../icons";
import { Coin, Icon, type IconName, Star } from "./icons";

export {
  FriendName,
  HeartLevel,
  HeartRow,
  LevelNote,
} from "./friendship";
export { Coin, Icon, type IconName, Star } from "./icons";
export { Modal } from "./Modal";
export {
  BoxPic,
  CritterFace,
  GadgetPic,
  HatPic,
  ItemPic,
  WearPic,
} from "./portraits";

export const SKILL_NAMES: Record<Terrain, string> = {
  run: "Run",
  swim: "Swim",
  climb: "Climb",
  fly: "Fly",
};

export type Tone = "green" | "yellow" | "blue" | "coral" | "purple" | "white";

export interface ButtonProps {
  tone?: Tone;
  size?: "big" | "tile" | "round";
  icon?: IconName;
  /** Needed when there is no text. */
  label?: string;
  /** Pulses to show the next sensible step. */
  hint?: boolean;
  /** A count or mark in the corner; 0 and "" hide it. */
  badge?: number | string;
  disabled?: boolean;
  class?: string;
  /** What a tap sounds like, where it is not the usual one (clicks.ts). */
  sound?: EffectId | "none" | undefined;
  /** Works while other fingers are on the screen, too. */
  anyFinger?: boolean;
  onClick: () => void;
  children?: ComponentChildren;
}

export function Button(p: ButtonProps) {
  const iconSize = p.size === "tile" ? 32 : p.size === "big" ? 30 : 24;
  return (
    <button
      type="button"
      class={`cd-btn ${p.tone ?? "white"} ${p.size ?? ""}${p.hint ? " hint" : ""} ${p.class ?? ""}`}
      aria-label={p.label}
      data-sound={
        p.sound ??
        (p.icon === "back" || p.icon === "close" ? "back" : undefined)
      }
      disabled={p.disabled}
      onClick={p.onClick}
      onPointerUp={(e) => {
        // A finger that is not the first on the screen makes no click.
        if (p.anyFinger && !e.isPrimary && !p.disabled) p.onClick();
      }}
    >
      {p.icon && <Icon name={p.icon} size={iconSize} />}
      {p.children !== undefined && (
        <span class="cd-btn-text">{p.children}</span>
      )}
      {!!p.badge && <span class="cd-badge">{p.badge}</span>}
    </button>
  );
}

/** What it costs, on a button. */
export function Price({ coins }: { coins: number }) {
  return (
    <span class="cd-price">
      <Coin size={26} />
      {coins}
    </span>
  );
}

export function Card(p: { class?: string; children: ComponentChildren }) {
  return <div class={`cd-card ${p.class ?? ""}`}>{p.children}</div>;
}

export function CoinPill({ coins }: { coins: number }) {
  return (
    <div class="cd-coins" role="status" aria-label={`${coins} coins`}>
      <Coin size={28} />
      {coins}
    </div>
  );
}

/** More letters than this and a title may need smaller ones. */
export const LONG_TITLE = 16;

export function TopBar(p: {
  title?: string;
  /** Left out while the player has no coins to show. */
  coins?: number;
  onBack?: () => void;
  /** The back button glows. */
  backHint?: boolean;
  /** Shown at the left when there is no back button. */
  left?: ComponentChildren;
}) {
  return (
    <header class="cd-top">
      {p.onBack ? (
        <Button
          size="round"
          icon="back"
          label="Back"
          hint={p.backHint}
          onClick={p.onBack}
        />
      ) : (
        p.left
      )}
      <h1 class={(p.title?.length ?? 0) > LONG_TITLE ? "long" : ""}>
        {p.title}
      </h1>
      {p.coins !== undefined && <CoinPill coins={p.coins} />}
    </header>
  );
}

export function TerrainBadge(p: { terrain: Terrain; size?: number }) {
  const size = p.size ?? 28;
  return (
    <span
      class={`cd-terrain t-${p.terrain}`}
      style={{ width: size, height: size }}
    >
      <TerrainIcon terrain={p.terrain} size={Math.round(size * 0.68)} />
    </span>
  );
}

/** The ceiling sits at this share of a skill bar. */
const CEILING_AT = 0.86;

/** No skill goes higher. */
const FULL_SKILL = 100;

/** A skill against the ceiling; the striped end is what later cups open. */
export function StatBar(p: {
  terrain: Terrain;
  value: number;
  ceiling: number;
}) {
  // The best there is: no more to come, so the bar is full, and gold.
  const top = p.value >= FULL_SKILL;
  const fill = top ? 1 : Math.min(1, (p.value / p.ceiling) * CEILING_AT);
  return (
    <div
      class={`cd-stat t-${p.terrain}${top ? " top" : ""}`}
      role="img"
      aria-label={`${SKILL_NAMES[p.terrain]} ${p.value} of ${p.ceiling}`}
    >
      <TerrainBadge terrain={p.terrain} />
      <span class="cd-stat-track">
        <span class="cd-stat-fill" style={{ width: `${fill * 100}%` }} />
        {!top && (
          <span class="cd-stat-shut" style={{ left: `${CEILING_AT * 100}%` }} />
        )}
      </span>
      <b>{p.value}</b>
    </div>
  );
}

export function StarRow(p: { stars: number; of?: number; size?: number }) {
  return (
    <div class="cd-stars" role="img" aria-label={`${p.stars} stars`}>
      {Array.from({ length: p.of ?? 3 }, (_, i) => (
        <Star key={i} on={i < p.stars} size={p.size ?? 40} />
      ))}
    </div>
  );
}

/** The steps of a cup: done ones ticked, the last one a trophy. */
export function StepDots(p: { done: number; of: number; fresh?: boolean }) {
  return (
    <div
      class="cd-dots"
      role="img"
      aria-label={`${p.done} of ${p.of} races cleared`}
    >
      {Array.from({ length: p.of }, (_, i) => {
        const done = i < p.done;
        const pop = p.fresh && i === p.done - 1 ? " pop" : "";
        return (
          <span key={i} class={`cd-dot${done ? " done" : ""}${pop}`}>
            {i === p.of - 1 ? (
              <Icon name="trophy" size={20} />
            ) : done ? (
              <Icon name="tick" size={16} />
            ) : (
              i + 1
            )}
          </span>
        );
      })}
    </div>
  );
}

const CONFETTI = ["#ff7a5c", "#ffc933", "#3ecf5b", "#3fb2ff", "#a978f0"];

export function Confetti() {
  return (
    <div class="cd-confetti" aria-hidden="true">
      {Array.from({ length: 64 }, (_, i) => (
        <i
          key={i}
          style={{
            left: `${(i * 37) % 100}%`,
            background: CONFETTI[i % CONFETTI.length],
            width: `${8 + (i % 4) * 2}px`,
            animationDelay: `${((i * 53) % 100) / 70}s`,
            animationDuration: `${2 + ((i * 29) % 10) / 6}s`,
            "--sway": `${((i * 31) % 90) - 45}px`,
          }}
        />
      ))}
    </div>
  );
}

/** Counts from one number to another over a second, after a short wait. */
export function useCountUp(from: number, to: number, waitMs = 500): number {
  const [value, setValue] = useState(from);
  useEffect(() => {
    let id = 0;
    const start = performance.now() + waitMs;
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / 1000));
      setValue(Math.round(from + (to - from) * (1 - (1 - t) ** 3)));
      if (t < 1) id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [from, to, waitMs]);
  return value;
}
