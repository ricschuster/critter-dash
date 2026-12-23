/** Says with a picture and two words that a run is a special one. */
import type { SpecialRun } from "../../core/training";
import type { Critter } from "../../core/types";
import { CritterFace } from "../kit";
import { SPECIAL_NAMES, SpecialPicture } from "./pictures";

export function SpecialCard(p: {
  special: SpecialRun;
  /** Who runs ahead in a chase. */
  friend: Critter | null;
  class?: string;
}) {
  return (
    <div class={`tr-special ${p.special} ${p.class ?? ""}`} role="status">
      <SpecialPicture special={p.special}>
        {p.special === "chase" && p.friend && (
          <CritterFace
            speciesId={p.friend.speciesId}
            colour={p.friend.colour}
            hat={p.friend.hat ?? null}
            wear={p.friend.wear}
          />
        )}
      </SpecialPicture>
      <b>{SPECIAL_NAMES[p.special]}!</b>
    </div>
  );
}
