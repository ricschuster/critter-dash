/** Best friends on screen: hearts, the looks they bring, and the golden name. */
import {
  LEVEL_FROM,
  type LevelUp,
  LOOKS,
  levelOf,
  levelShare,
  looksOf,
  TOP_LEVEL,
} from "../../core/friendship";
import type { OwnedCritter } from "../../core/profile";
import type { LookId } from "../../core/types";
import { Coin, Icon, type IconName } from "./icons";
import "./friendship.css";

const LOOK_ICONS: Record<LookId, IconName> = {
  trail: "star",
  pattern: "colour",
  plate: "crown",
};

/** The name of a critter; a best friend has it on a golden plate. */
export function FriendName({ friend }: { friend: OwnedCritter }) {
  if (!looksOf(friend).includes("plate")) return <h1>{friend.name}</h1>;
  return (
    <h1 class="cd-gold-name">
      <Icon name="crown" size={24} />
      <span>{friend.name}</span>
    </h1>
  );
}

/** One heart with the level on it. */
export function HeartLevel({ level }: { level: number }) {
  return (
    <span class="cd-heart" role="img" aria-label={`Friends level ${level}`}>
      <Icon name="heart" size={34} />
      <b aria-hidden="true">{level}</b>
    </span>
  );
}

/**
 * Ten hearts, the next one filling up. Three of them are the looks: buttons
 * that take a won look off and put it on again.
 */
export function HeartRow(p: {
  friend: OwnedCritter;
  onLook: (look: LookId) => void;
}) {
  const level = levelOf(p.friend);
  const worn = looksOf(p.friend);
  return (
    <fieldset class="cd-hearts" aria-label={`Friends level ${level}`}>
      {LEVEL_FROM.map((_, i) => {
        const n = i + 1;
        const full = n <= level;
        const share = full ? 1 : n === level + 1 ? levelShare(p.friend) : 0;
        const look = LOOKS.find((l) => l.level === n);
        const heart = (
          <span class="cd-heart-fill" style={{ "--share": share }}>
            <Icon name="heart" size={look ? 46 : 24} />
            <Icon name="heart" size={look ? 46 : 24} />
          </span>
        );
        if (!look)
          return (
            <span key={n} class="cd-heart-step">
              {heart}
            </span>
          );
        return (
          <button
            type="button"
            key={n}
            class={`cd-heart-look${full ? " won" : ""}`}
            aria-label={full ? look.name : `${look.name}: level ${n}`}
            aria-pressed={full ? worn.includes(look.id) : undefined}
            data-sound="equip"
            disabled={!full}
            onClick={() => p.onLook(look.id)}
          >
            {heart}
            <Icon name={LOOK_ICONS[look.id]} size={20} />
          </button>
        );
      })}
    </fieldset>
  );
}

/** A small word at the end of a race or a training run. */
export function LevelNote({ up }: { up: LevelUp }) {
  return (
    <span class={`cd-level-note${up.look ? " look" : ""}`}>
      <HeartLevel level={up.level} />
      <span>
        {up.look
          ? `${up.look.name}!`
          : up.level === TOP_LEVEL
            ? "Best friends!"
            : `${up.name} likes you!`}
      </span>
      {up.look && <Icon name={LOOK_ICONS[up.look.id]} size={20} />}
      <span class="cd-level-coins">
        +{up.coins}
        <Coin size={20} />
      </span>
    </span>
  );
}
