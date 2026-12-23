/**
 * The training screen: the next race, and one big tile per skill with a flag on
 * the one which that race needs most.
 */

import { TERRAINS } from "../../core/critters";
import { sectionType } from "../../core/sections";
import type { SpecialRun } from "../../core/training";
import type { Critter, Terrain, ThemeId, Track, Worn } from "../../core/types";
import {
  CritterFace,
  Icon,
  SKILL_NAMES,
  StatBar,
  TerrainBadge,
  TopBar,
} from "../kit";
import { PlacePicture } from "./pictures";
import { SpecialCard } from "./SpecialCard";
import "./training.css";

export interface TrainMenuProps {
  name: string;
  speciesId: string;
  colour: string;
  hat: string | null;
  wear?: Worn | undefined;
  stats: Record<Terrain, number>;
  ceiling: number;
  coins: number;
  /** Of the next race; null when all are won. */
  track: Track | null;
  /** The skill that helps most there. */
  needed: Terrain;
  /** The tile that pulses; null when it is time to race. */
  suggested: Terrain | null;
  /** Skills in which a run counts double, to catch up with a friend. */
  doubled: readonly Terrain[];
  /** The next run: its world, and whether it is a special one. */
  world: ThemeId;
  special: SpecialRun | null;
  friend: Critter | null;
  onPick: (terrain: Terrain) => void;
  onRace: () => void;
  onBack: () => void;
}

export function TrainMenu(p: TrainMenuProps) {
  // At the ceiling everywhere there is nothing to point at.
  const room = p.stats[p.needed] < p.ceiling;
  return (
    <div class="cd-screen tr-menu">
      <TopBar title={`Train ${p.name}`} coins={p.coins} onBack={p.onBack} />
      <div class={`tr-top${p.special ? " special" : ""}`}>
        <div class="tr-face">
          <CritterFace
            speciesId={p.speciesId}
            colour={p.colour}
            hat={p.hat}
            wear={p.wear}
          />
        </div>
        {p.track && (
          <NextRace
            track={p.track}
            ready={p.suggested === null}
            onRace={p.onRace}
          />
        )}
        {p.special && <SpecialCard special={p.special} friend={p.friend} />}
      </div>
      <div class="tr-tiles">
        {TERRAINS.map((t) => (
          <button
            type="button"
            key={t}
            class={`cd-btn tr-tile t-${t}${t === p.suggested ? " hint" : ""}`}
            aria-label={SKILL_NAMES[t]}
            data-sound="select"
            onClick={() => p.onPick(t)}
          >
            <PlacePicture terrain={t} world={p.world} special={p.special} />
            <span class="tr-name">{SKILL_NAMES[t]}</span>
            {p.doubled.includes(t) && <span class="tr-double">x2</span>}
            {room && p.track && t === p.needed && (
              <span class="tr-flag">
                <Icon name="flag" size={26} />
                Next race
              </span>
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

/** The way to the next race: its name and the terrains it has. */
function NextRace(p: { track: Track; ready: boolean; onRace: () => void }) {
  const terrains = p.track.sections.map((s) => sectionType(s.kind).terrain);
  return (
    <button
      type="button"
      class={`cd-btn tr-next${p.ready ? " green hint" : ""}`}
      aria-label={`Next race: ${p.track.name}`}
      data-sound="select"
      onClick={p.onRace}
    >
      <Icon name="flag" size={38} />
      <span class="tr-next-words">
        <span>{p.track.name}</span>
        <span class="tr-next-terrains">
          {TERRAINS.filter((t) => terrains.includes(t)).map((t) => (
            <TerrainBadge key={t} terrain={t} size={28} />
          ))}
        </span>
      </span>
    </button>
  );
}
