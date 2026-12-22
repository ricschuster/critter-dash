import { Button } from "../ui/kit";
import { stepCritter } from "./critterStage";
import type { GameStore } from "./store";

/** Arrows at both sides of the critter to change to another one. */
export function CritterArrows({ store }: { store: GameStore }) {
  if ((store.profile?.critters.length ?? 0) < 2) return null;
  return (
    <div class="cd-arrows">
      <Button
        size="round"
        icon="left"
        label="Critter before"
        onClick={() => stepCritter(store, -1)}
      />
      <Button
        size="round"
        icon="right"
        label="Next critter"
        onClick={() => stepCritter(store, 1)}
      />
    </div>
  );
}
