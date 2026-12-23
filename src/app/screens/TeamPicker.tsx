/** Who runs this leg of the relay? Friends of other legs trade places. */
import { useMemo } from "preact/hooks";
import { critterSound } from "../../audio/ids";
import { TERRAINS } from "../../core/critters";
import { relayTeam } from "../../core/modes";
import { type Profile, toRaceCritter } from "../../core/profile";
import type { Terrain } from "../../core/types";
import { Button, CritterFace, Modal, TerrainBadge } from "../../ui/kit";
import type { GameStore } from "../store";
import { useBack } from "../useBack";

const QUESTION: Record<Terrain, string> = {
  run: "Who runs?",
  swim: "Who swims?",
  climb: "Who climbs?",
  fly: "Who flies?",
};

export function TeamPicker(p: {
  store: GameStore;
  profile: Profile;
  terrain: Terrain;
  /** Skills above it do not count in this race. */
  ceiling: number;
  onPick: (speciesId: string) => void;
  onClose: () => void;
}) {
  const { profile, terrain } = p;
  useBack(p.store, p.onClose);
  const team = useMemo(() => relayTeam(profile), [profile]);
  const friends = [...profile.critters].sort(
    (a, b) => b.stats[terrain] - a.stats[terrain],
  );
  return (
    <Modal label={QUESTION[terrain]}>
      <div class="cd-picker">
        <header>
          <h2>{QUESTION[terrain]}</h2>
          <Button size="round" icon="close" label="Close" onClick={p.onClose} />
        </header>
        <div class="cd-picker-list">
          {friends.map((owned) => {
            const c = toRaceCritter(profile, owned);
            const skill = Math.min(c.stats[terrain], p.ceiling);
            const leg = TERRAINS.find((t) => team[t] === c.speciesId);
            return (
              <button
                type="button"
                key={c.speciesId}
                class={leg === terrain ? "on" : ""}
                aria-label={`${c.name}, ${skill}`}
                aria-pressed={leg === terrain}
                data-sound={critterSound(c.speciesId) ?? "select"}
                onClick={() => p.onPick(c.speciesId)}
              >
                <span class="cd-picker-face">
                  <CritterFace
                    speciesId={c.speciesId}
                    colour={c.colour}
                    hat={c.hat}
                    wear={c.wear}
                  />
                </span>
                <b>{c.name}</b>
                <span class="cd-team-skill">
                  <TerrainBadge terrain={terrain} size={22} />
                  {skill}
                </span>
                {leg && leg !== terrain && (
                  <span class="cd-picker-leg">
                    <TerrainBadge terrain={leg} size={26} />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </Modal>
  );
}
