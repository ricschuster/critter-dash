/** One gadget large: what it does, buying it, and its level up. */
import { useState } from "preact/hooks";
import { play } from "../audio/effects";
import { findGadget, gadgetAtLevel } from "../core/gadgets";
import { canUpgrade, type Profile } from "../core/profile";
import { markHintSeen } from "../core/rewards";
import { buyGadget, price, shopGadgets, upgradeGadget } from "../core/shop";
import type { Gadget } from "../core/types";
import {
  Button,
  GadgetPic,
  Icon,
  Modal,
  Price,
  SKILL_NAMES,
  TerrainBadge,
} from "../ui/kit";
import { sourceOf } from "./collect";
import { UPGRADE_HINT } from "./hints";
import type { GameStore } from "./store";
import { useBack } from "./useBack";

/** The best boost there is, for the length of the bar. */
const FULL_BOOST = 0.63;
/** The longest a gadget can run over a whole race, in seconds. */
const FULL_SECONDS = 9;

const percent = (x: number) => `${Math.round(x * 100)}%`;

export function SourceLine({ profile, id }: { profile: Profile; id: string }) {
  const source = sourceOf(profile, id);
  if (source.from === "cup")
    return (
      <span class="cd-source">
        <Icon name="lock" size={14} /> {source.name}
      </span>
    );
  return (
    <span class="cd-source">
      <Icon name={source.from} size={15} />{" "}
      {source.from === "shop" ? "Shop" : "Box"}
    </span>
  );
}

export function GadgetSheet(p: {
  store: GameStore;
  profile: Profile;
  id: string;
  /** The way out is being shown: Close glows. */
  guide?: boolean;
  /** `guided`: the way out is still to be shown on the screen. */
  onClose: (guided: boolean) => void;
}) {
  const { store, profile, id } = p;
  const gadget = findGadget(id);
  /** Counts what was just gained here, to play its moment again. */
  const [moment, setMoment] = useState(0);
  const [bought, setBought] = useState(false);
  /** The level up with the glowing button was done here or before. */
  const [guided, setGuided] = useState(p.guide ?? false);
  const close = () => p.onClose(guided);
  useBack(store, close);
  if (!gadget) return null;
  const up = canUpgrade(profile, id);
  const owned = up.reason !== "not-owned";
  const now = gadgetAtLevel(id, Math.max(1, up.level));
  const next = up.cost === null ? null : gadgetAtLevel(id, up.level + 1);

  const levelUp = () => {
    const top = up.level + 1 === up.top;
    if (!profile.seenHints.includes(UPGRADE_HINT)) setGuided(true);
    store.update((q) => markHintSeen(upgradeGadget(q, id), UPGRADE_HINT));
    setBought(false);
    setMoment((n) => n + 1);
    play("upgrade");
    if (top) play("cheer", { delay: 0.3 });
  };
  const buy = () => {
    store.update((q) => buyGadget(q, id));
    setBought(true);
    setMoment((n) => n + 1);
    play("buy");
    play("coins", { delay: 0.15 });
  };
  return (
    <Modal label={gadget.name}>
      <div class={`cd-sheet tier-${gadget.tier}`}>
        <Button
          size="round"
          icon="close"
          label="Close"
          class="cd-sheet-close"
          hint={guided}
          onClick={close}
        />
        <div
          class={`cd-sheet-pic${owned ? "" : " unknown"}${moment ? " moment" : ""}`}
          key={moment}
        >
          <GadgetPic id={id} />
          {moment > 0 && <Sparks />}
          {moment > 0 && (
            <b class="cd-moment-word">
              {bought ? "New!" : `Level ${up.level}`}
            </b>
          )}
        </div>
        <h2>{gadget.name}</h2>
        <div class="cd-sheet-where">
          {gadget.terrains.map((t) => (
            <span key={t}>
              <TerrainBadge terrain={t} size={30} />
              {SKILL_NAMES[t]}
            </span>
          ))}
        </div>
        <GadgetFacts now={now} next={next} />
        {owned ? (
          <Levels level={up.level} top={up.top} fresh={moment > 0 && !bought} />
        ) : (
          <SourceLine profile={profile} id={id} />
        )}
        <SheetAction
          profile={profile}
          id={id}
          onUp={levelUp}
          onBuy={buy}
          hint={!profile.seenHints.includes(UPGRADE_HINT)}
        />
      </div>
    </Modal>
  );
}

function SheetAction(p: {
  profile: Profile;
  id: string;
  hint: boolean;
  onUp: () => void;
  onBuy: () => void;
}) {
  const { profile, id } = p;
  const up = canUpgrade(profile, id);
  if (up.reason === "top")
    return (
      <div class="cd-top-level">
        <Icon name="trophy" size={30} /> Top level!
      </div>
    );
  const buying = up.reason === "not-owned";
  if (buying && !shopGadgets(profile).includes(id)) return null;
  const cost = (buying ? price(id) : up.cost) ?? 0;
  const short = cost - profile.coins;
  return (
    <>
      <Button
        tone="green"
        size="big"
        icon={buying ? "shop" : "up"}
        class="cd-sheet-act"
        disabled={short > 0}
        hint={!buying && p.hint && short <= 0}
        onClick={buying ? p.onBuy : p.onUp}
      >
        {buying ? "Buy" : "Level up"} <Price coins={cost} />
      </Button>
      <CoinsShort short={short} />
    </>
  );
}

export function CoinsShort({ short }: { short: number }) {
  if (short <= 0) return null;
  return (
    <p class="cd-short">
      {short} more {short === 1 ? "coin" : "coins"} to go
    </p>
  );
}

/** Boost as a bar with the next level's gain, and each use as long as it lasts. */
function GadgetFacts({ now, next }: { now: Gadget; next: Gadget | null }) {
  const boost = percent(now.boost);
  return (
    <div class="cd-facts">
      <div
        class="cd-fact"
        role="img"
        aria-label={`${boost} faster${next ? `, ${percent(next.boost)} at the next level` : ""}`}
      >
        <Icon name="bolt" size={26} />
        <span class="cd-fact-bar">
          {next && (
            <i
              class="more"
              style={{ width: percent(next.boost / FULL_BOOST) }}
            />
          )}
          <i style={{ width: percent(now.boost / FULL_BOOST) }} />
        </span>
        <b>+{boost}</b>
      </div>
      <div
        class="cd-fact"
        role="img"
        aria-label={`${now.uses} times, ${now.secondsPerUse} seconds each`}
      >
        <Icon name="clock" size={26} />
        <span class="cd-fact-uses">
          {Array.from({ length: now.uses }, (_, i) => (
            <i
              key={i}
              style={{ width: percent(now.secondsPerUse / FULL_SECONDS) }}
            />
          ))}
        </span>
        <b>
          {now.uses} x {now.secondsPerUse}s
        </b>
      </div>
    </div>
  );
}

function Levels(p: { level: number; top: number; fresh: boolean }) {
  return (
    <div
      class="cd-levels"
      role="img"
      aria-label={`Level ${p.level} of ${p.top}`}
    >
      {Array.from({ length: p.top }, (_, i) => (
        <i
          key={i}
          class={`${i < p.level ? "on" : ""}${p.fresh && i === p.level - 1 ? " fresh" : ""}`}
        />
      ))}
    </div>
  );
}

/** Stars flying out from the middle. */
export function Sparks() {
  return (
    <span class="cd-sparks" aria-hidden="true">
      {Array.from({ length: 12 }, (_, i) => (
        <i key={i} style={{ "--turn": `${i * 30 + (i % 2) * 9}deg` }} />
      ))}
    </span>
  );
}
