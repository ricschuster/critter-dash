/** The training screen: one big tile per skill, the weakest one marked. */
import { TERRAINS } from "../../core/critters";
import type { SpecialRun } from "../../core/training";
import type { Critter, Terrain, ThemeId } from "../../core/types";
import { CritterFace, SKILL_NAMES, StatBar, TopBar } from "../kit";
import { PlacePicture } from "./pictures";
import { SpecialCard } from "./SpecialCard";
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
  /** Skills in which a run counts double, to catch up with a friend. */
  doubled: readonly Terrain[];
  /** The next run: its world, and whether it is a special one. */
  world: ThemeId;
  special: SpecialRun | null;
  friend: Critter | null;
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
      <div class={`tr-top${p.special ? " special" : ""}`}>
        <div class="tr-face">
          <CritterFace speciesId={p.speciesId} colour={p.colour} hat={p.hat} />
        </div>
        {p.special && <SpecialCard special={p.special} friend={p.friend} />}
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
            <PlacePicture terrain={t} world={p.world} special={p.special} />
            <span class="tr-name">{SKILL_NAMES[t]}</span>
            {p.doubled.includes(t) && <span class="tr-double">x2</span>}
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
