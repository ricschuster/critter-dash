/** After a run: the stars pop one by one, the bar grows, then the buttons. */
import { useEffect, useState } from "preact/hooks";
import { acornSemitones, play } from "../../audio/effects";
import type { FestivalGain } from "../../core/festival";
import type { LevelUp } from "../../core/friendship";
import type { Stars } from "../../core/training";
import type { Terrain } from "../../core/types";
import {
  Button,
  Card,
  Coin,
  LevelNote,
  SKILL_NAMES,
  Star,
  StatBar,
} from "../kit";
import { PresentCards, TokenLine } from "../kit/festive";

/** What the run paid, already saved. */
export interface TrainingGain {
  before: number;
  gained: number;
  /** Paid instead of points when the skill is at the ceiling. */
  coins: number;
  /** Paid on top for a special run, and part of `coins`. */
  bonus: number;
  /** The gain was doubled, to catch up with a friend. */
  doubled: boolean;
  ceiling: number;
  /** You are better friends now. */
  friend: LevelUp | null;
  /** Tokens and presents, while a festival runs. */
  festival: FestivalGain | null;
}

const STAR_MS = 380;
const GAIN_MS = 350;
const BUTTONS_MS = 650;
/** The skill goes up one at a time. */
const TICK_MS = 110;

/** What a run reached for the first time: a full skill or the next ten. */
export function skillMoment({
  before,
  gained,
  ceiling,
}: TrainingGain): string | null {
  const now = before + gained;
  if (gained === 0) return null;
  if (now >= ceiling) return "Full!";
  const ten = Math.floor(now / 10) * 10;
  return ten > before ? `${ten}!` : null;
}

export function EndPanel(p: {
  terrain: Terrain;
  stars: Stars;
  gain: TrainingGain;
  /** The button that pulses: the same skill once more, or on. */
  next: "again" | "done";
  onAgain: () => void;
  onDone: () => void;
}) {
  const { stars, gain } = p;
  /** One step per star, then the gain, then the buttons. */
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (step >= stars + 2) return;
    const wait = step < stars ? STAR_MS : step === stars ? GAIN_MS : BUTTONS_MS;
    const id = setTimeout(() => {
      if (step < stars) play(`star-${(step + 1) as Stars}`);
      setStep(step + 1);
    }, wait);
    return () => clearTimeout(id);
  }, [step, stars]);
  const paid = step > stars;
  const [ticks, setTicks] = useState(0);
  useEffect(() => {
    if (!paid || ticks >= gain.gained) return;
    const id = setTimeout(() => {
      play("acorn", { semitones: acornSemitones(ticks + 1) });
      setTicks(ticks + 1);
    }, TICK_MS);
    return () => clearTimeout(id);
  }, [paid, ticks, gain.gained]);
  useEffect(() => {
    if (paid && gain.coins > 0) play("coins");
  }, [paid]);
  const moment = ticks > 0 && ticks >= gain.gained ? skillMoment(gain) : null;
  const ready = step > stars + 1;
  return (
    <Card class={`tr-end${gain.festival ? " festive" : ""}`}>
      <div class="tr-end-stars" role="img" aria-label={`${stars} stars`}>
        {[1, 2, 3].map((n) => (
          <span key={n} class={n <= Math.min(step, stars) ? "on" : ""}>
            <Star on={n <= Math.min(step, stars)} size={n === 2 ? 88 : 72} />
          </span>
        ))}
      </div>
      <div class="tr-gain">
        <h2>{SKILL_NAMES[p.terrain]}</h2>
        {moment && <b class="tr-moment">{moment}</b>}
        {paid && gain.gained > 0 && gain.bonus > 0 && (
          <span class="tr-bonus">
            +{gain.bonus}
            <Coin size={26} />
          </span>
        )}
        {paid && gain.doubled && <span class="tr-double">x2</span>}
        <span class={`tr-plus${paid ? " on" : ""} t-${p.terrain}`}>
          +{gain.gained || gain.coins}
          {gain.gained === 0 && <Coin size={30} />}
        </span>
      </div>
      {gain.friend && (
        <div class="tr-friend">{paid && <LevelNote up={gain.friend} />}</div>
      )}
      <StatBar
        terrain={p.terrain}
        value={gain.before + ticks}
        ceiling={gain.ceiling}
      />
      {gain.festival && (
        <div class={`tr-festival${paid ? " on" : ""}`}>
          <TokenLine gain={gain.festival} />
          {paid && <PresentCards gain={gain.festival} />}
        </div>
      )}
      <div class={`tr-end-buttons${ready ? " on" : ""}`}>
        <Button
          tone="blue"
          size="big"
          icon="retry"
          class="grow"
          sound={ready ? undefined : "none"}
          disabled={!ready}
          hint={ready && p.next === "again"}
          onClick={p.onAgain}
        >
          Again
        </Button>
        <Button
          tone="green"
          size="big"
          icon="tick"
          class="grow"
          sound={ready ? undefined : "none"}
          disabled={!ready}
          hint={ready && p.next === "done"}
          onClick={p.onDone}
        >
          Done
        </Button>
      </div>
    </Card>
  );
}
