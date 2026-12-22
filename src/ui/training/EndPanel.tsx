/** After a run: the stars pop one by one, the bar grows, then the buttons. */
import { useEffect, useState } from "preact/hooks";
import { play } from "../../audio/effects";
import type { Stars } from "../../core/training";
import type { Terrain } from "../../core/types";
import { Button, Card, Coin, SKILL_NAMES, Star, StatBar } from "../kit";

/** What the run paid, already saved. */
export interface TrainingGain {
  before: number;
  gained: number;
  /** Paid instead of points when the skill is at the ceiling. */
  coins: number;
  ceiling: number;
}

const STAR_MS = 380;
const GAIN_MS = 350;
const BUTTONS_MS = 650;

export function EndPanel(p: {
  terrain: Terrain;
  stars: Stars;
  gain: TrainingGain;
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
  const ready = step > stars + 1;
  return (
    <Card class="tr-end">
      <div class="tr-end-stars" role="img" aria-label={`${stars} stars`}>
        {[1, 2, 3].map((n) => (
          <span key={n} class={n <= Math.min(step, stars) ? "on" : ""}>
            <Star on={n <= Math.min(step, stars)} size={n === 2 ? 88 : 72} />
          </span>
        ))}
      </div>
      <div class="tr-gain">
        <h2>{SKILL_NAMES[p.terrain]}</h2>
        <span class={`tr-plus${paid ? " on" : ""} t-${p.terrain}`}>
          +{gain.gained || gain.coins}
          {gain.gained === 0 && <Coin size={30} />}
        </span>
      </div>
      <StatBar
        terrain={p.terrain}
        value={gain.before + (paid ? gain.gained : 0)}
        ceiling={gain.ceiling}
      />
      <div class={`tr-end-buttons${ready ? " on" : ""}`}>
        <Button
          tone="blue"
          size="big"
          icon="retry"
          class="grow"
          sound={ready ? undefined : "none"}
          disabled={!ready}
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
          onClick={p.onDone}
        >
          Done
        </Button>
      </div>
    </Card>
  );
}
