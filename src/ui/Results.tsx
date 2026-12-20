import { useState } from "preact/hooks";
import { M1_CRITTERS } from "../core/critters";
import type { RaceResult, RacerResult } from "../core/types";
import { raceWhy } from "../core/why";
import { ordinal } from "../view/hudState";
import {
  barFraction,
  barScale,
  podiumOrder,
  secondsLabel,
} from "../view/resultsState";
import { Face, TerrainIcon } from "./icons";
import "./menu.css";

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
  const [open, setOpen] = useState<string | null>(null);
  const toggle = (key: string) => setOpen(open === key ? null : key);
  const why = raceWhy(result, mine);
  const scale = barScale(why);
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
        <div class="why-head">
          <span>Why?</span>
          {target && (
            <span class="vs">
              vs
              <span class="mini-face">
                <RacerFace racer={target} />
              </span>
            </span>
          )}
        </div>
        <div class="why">
          {why.rows.map((row) => {
            const gained = row.delta < 0;
            const frac = barFraction(row.delta, scale) * 100;
            const key = row.terrain;
            return (
              <button
                type="button"
                key={key}
                class="why-row"
                aria-expanded={open === key}
                data-terrain={row.terrain}
                onClick={() => toggle(key)}
              >
                <span
                  class={`kind kind-${row.terrain === "fly" ? "glide" : row.terrain}`}
                >
                  <TerrainIcon terrain={row.terrain} size={22} />
                </span>
                <span class="bar-area">
                  <span class="bar-mid" />
                  <span
                    class={`bar ${gained ? "gain" : "loss"}`}
                    style={{ width: `${frac / 2}%` }}
                  />
                </span>
                <span class="why-end">
                  {open === key ? (
                    <span class="secs">{secondsLabel(row.delta)}</span>
                  ) : (
                    row.trainThis && <span class="train">{"\u25B2"} train</span>
                  )}
                </span>
              </button>
            );
          })}
          <button
            type="button"
            class="why-row gadget-row"
            aria-expanded={open === "gadget"}
            data-terrain="gadget"
            onClick={() => toggle("gadget")}
          >
            <span class="kind kind-gadget">
              <span class="bubble" />
            </span>
            <span class="bar-area">
              <span class="bar-mid" />
              {why.gadget && (
                <span
                  class="bar gain"
                  style={{
                    width: `${barFraction(why.gadget.saved, scale) * 50}%`,
                  }}
                />
              )}
            </span>
            <span class="why-end">
              {why.gadget === null ? (
                <span class="off">off</span>
              ) : (
                open === "gadget" && (
                  <span class="secs">{secondsLabel(-why.gadget.saved)}</span>
                )
              )}
            </span>
          </button>
        </div>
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
