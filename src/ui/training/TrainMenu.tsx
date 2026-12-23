/** The training screen: one big tile per skill, the weakest one marked. */
import { TERRAINS } from "../../core/critters";
import type { Terrain } from "../../core/types";
import { CritterFace, SKILL_NAMES, StatBar, TopBar } from "../kit";
import { PlacePicture } from "./pictures";
import "./training.css";

export interface TrainMenuProps {
  name: string;
  speciesId: string;
  colour: string;
  hat: string | null;
  stats: Record<Terrain, number>;
  ceiling: number;
  coins: number;
  weakest: Terrain;
  /** Pulses: what the race results suggested, or the weakest. */
  suggested: Terrain;
  onPick: (terrain: Terrain) => void;
  onBack: () => void;
}

export function TrainMenu(p: TrainMenuProps) {
  // At the ceiling everywhere there is nothing to point at.
  const room = p.stats[p.weakest] < p.ceiling;
  // Among equals none is the weakest.
  const lowest = TERRAINS.filter((t) => p.stats[t] === p.stats[p.weakest]);
  return (
    <div class="cd-screen tr-menu">
      <TopBar title={`Train ${p.name}`} coins={p.coins} onBack={p.onBack} />
      <div class="tr-face">
        <CritterFace speciesId={p.speciesId} colour={p.colour} hat={p.hat} />
      </div>
      <div class="tr-tiles">
        {TERRAINS.map((t) => (
          <button
            type="button"
            key={t}
            class={`cd-btn tr-tile t-${t}${room && t === p.suggested ? " hint" : ""}`}
            aria-label={SKILL_NAMES[t]}
            data-sound="select"
            onClick={() => p.onPick(t)}
          >
            <PlacePicture terrain={t} />
            <span class="tr-name">{SKILL_NAMES[t]}</span>
            {room && t === p.weakest && lowest.length === 1 && (
              <span class="tr-weak">Weakest</span>
            )}
            <span class="tr-bar">
              <StatBar terrain={t} value={p.stats[t]} ceiling={p.ceiling} />
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
