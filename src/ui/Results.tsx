import { M1_CRITTERS } from "../core/critters";
import type { RaceResult, RacerResult } from "../core/types";
import { raceWhy } from "../core/why";
import { ordinal } from "../view/hudState";
import { podiumOrder } from "../view/resultsState";
import { Face } from "./icons";
import "./menu.css";
import { WhyTable } from "./WhyTable";

export interface ResultsProps {
  result: RaceResult;
  mine: number;
  seed: number;
  onAgain: () => void;
  onBack: () => void;
}

const findCritter = (id: string) => M1_CRITTERS.find((c) => c.id === id);

function RacerFace({ racer }: { racer: RacerResult }) {
  const c = findCritter(racer.critterId);
  return c ? <Face speciesId={c.speciesId} colour={c.colour} /> : null;
}

function nameOf(racer: RacerResult): string {
  return findCritter(racer.critterId)?.name ?? racer.critterId;
}

export function Results({ result, mine, seed, onAgain, onBack }: ResultsProps) {
  const why = raceWhy(result, mine);
  const target = result.racers.find((r) => r.lane === why.against);
  const sorted = [...result.racers].sort((a, b) => a.place - b.place);
  return (
    <div class="menu results">
      <div class="menu-body">
        <div class="podium">
          {podiumOrder(result.racers).map((r) => (
            <div
              key={r.lane}
              class={`step p${r.place}${r.lane === mine ? " mine" : ""}`}
            >
              <span class="face">
                <RacerFace racer={r} />
              </span>
              <span class="step-name">{nameOf(r)}</span>
              <span class="step-block">{ordinal(r.place)}</span>
            </div>
          ))}
        </div>
        <ol class="places">
          {sorted.map((r) => (
            <li key={r.lane} class={r.lane === mine ? "mine" : ""}>
              <span class="pl">{ordinal(r.place)}</span>
              <span class="mini-face">
                <RacerFace racer={r} />
              </span>
              <span class="pl-name">{nameOf(r)}</span>
              <span class="pl-time">{r.finishTime.toFixed(1)} s</span>
            </li>
          ))}
        </ol>
        <WhyTable
          why={why}
          rival={target ? <RacerFace racer={target} /> : null}
        />
        <div class="menu-actions">
          <button type="button" class="back-btn" onClick={onBack}>
            Back
          </button>
          <button type="button" class="race-btn" onClick={onAgain}>
            Race again
          </button>
        </div>
        <div class="seed-small">seed {seed}</div>
      </div>
    </div>
  );
}
