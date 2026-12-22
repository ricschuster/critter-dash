/** The welcome window for a new friend, where they can be named at once. */
import { useEffect, useRef, useState } from "preact/hooks";
import { play } from "../audio/effects";
import { critterSound } from "../audio/ids";
import { playStinger } from "../audio/music";
import { type OwnedCritter, renameCritter } from "../core/profile";
import { MAX_NAME } from "../core/save";
import { Button, CritterFace, Modal } from "../ui/kit";
import type { GameStore } from "./store";
import { useBack } from "./useBack";

/** Taps this soon after the window opens do not count (ms). */
const CALM_MS = 500;

export function NewFriend(p: {
  store: GameStore;
  friend: OwnedCritter;
  onDone: () => void;
}) {
  const { speciesId } = p.friend;
  const [name, setName] = useState(p.friend.name);
  const opened = useRef(performance.now());
  const done = () => {
    // A quick double tap must not skip the new friend.
    if (performance.now() - opened.current < CALM_MS) return;
    p.store.update((profile) => renameCritter(profile, speciesId, name));
    p.onDone();
  };
  useBack(p.store, done);
  useEffect(() => {
    // The new friend's own motif, once the tune is over.
    const tune = playStinger("st-friend");
    const motif = critterSound(speciesId);
    if (!motif) return;
    const id = setTimeout(() => play(motif), (tune || 0.3) * 1000);
    return () => clearTimeout(id);
  }, []);
  return (
    <Modal label="New friend" quiet>
      <div class="cd-party">
        <span class="cd-party-pic">
          <CritterFace speciesId={speciesId} />
        </span>
        <h2>A new friend!</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            done();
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
        <Button tone="green" size="big" hint onClick={done}>
          Hooray!
        </Button>
      </div>
    </Modal>
  );
}
