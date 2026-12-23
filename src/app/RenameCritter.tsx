/** A small window to give a critter another name. */
import { useState } from "preact/hooks";
import { colourHex } from "../core/cosmetics";
import { type OwnedCritter, renameCritter } from "../core/profile";
import { MAX_NAME } from "../core/save";
import { Button, CritterFace, Modal } from "../ui/kit";
import type { GameStore } from "./store";
import { useBack } from "./useBack";

export function RenameCritter(p: {
  store: GameStore;
  critter: OwnedCritter;
  onClose: () => void;
}) {
  const { speciesId, colour, hat, wear } = p.critter;
  const [name, setName] = useState(p.critter.name);
  useBack(p.store, p.onClose);
  const save = () => {
    if (name.trim() === "") return;
    p.store.update((profile) => renameCritter(profile, speciesId, name));
    p.onClose();
  };
  return (
    <Modal label={`Rename ${p.critter.name}`} typing>
      <div class="cd-change">
        <span class="cd-change-face">
          <CritterFace
            speciesId={speciesId}
            colour={colourHex(speciesId, colour)}
            hat={hat ?? undefined}
            wear={wear}
          />
        </span>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <input
            type="text"
            value={name}
            maxLength={MAX_NAME}
            aria-label="Name"
            autocomplete="off"
            enterkeyhint="done"
            onInput={(e) => setName(e.currentTarget.value)}
          />
        </form>
        <div class="cd-row">
          <Button size="round" icon="back" label="Back" onClick={p.onClose} />
          <Button
            tone="green"
            class="grow"
            icon="tick"
            disabled={name.trim() === ""}
            onClick={save}
          >
            Save
          </Button>
        </div>
      </div>
    </Modal>
  );
}
