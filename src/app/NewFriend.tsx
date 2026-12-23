/**
 * The moment a new friend is won, wherever they come from: a bush rustles, the
 * friend leaps out in 3D and plays its quirk; then its name, already filled in.
 * A tap goes straight to the end.
 */
import { useEffect, useRef, useState } from "preact/hooks";
import { play } from "../audio/effects";
import { critterSound } from "../audio/ids";
import { playStinger } from "../audio/music";
import { colourHex } from "../core/cosmetics";
import { findSpecies } from "../core/critters";
import { type OwnedCritter, renameCritter } from "../core/profile";
import { MAX_NAME } from "../core/save";
import {
  Button,
  Confetti,
  CritterFace,
  Icon,
  Modal,
  SKILL_NAMES,
  TerrainBadge,
} from "../ui/kit";
import type { ArrivalStep } from "../view/friendScene";
import type { Framing } from "../view/homeScene";
import { useFriendStage } from "./friendStage";
import type { GameStore } from "./store";
import { useBack } from "./useBack";

/** Taps this soon after the window opens do not count (ms). */
const CALM_MS = 500;
/** The quirk has the screen to itself before the card comes (ms). */
const QUIRK_MS = 1500;

function framing(w: number, h: number): Framing {
  if (w > h) return { x: 0.31, y: 0.6, share: 0.46 };
  return { x: 0.5, y: 0.46, share: Math.min(0.32, (0.7 * w) / h) };
}

/** "the red panda", from the id of its species. */
export const kindOf = (speciesId: string): string =>
  speciesId.replaceAll("-", " ");

export function NewFriend(p: {
  store: GameStore;
  friend: OwnedCritter;
  onDone: () => void;
}) {
  const { speciesId, stats } = p.friend;
  const [name, setName] = useState(p.friend.name);
  const [typing, setTyping] = useState(false);
  const [step, setStep] = useState<ArrivalStep | null>(null);
  const [card, setCard] = useState(false);
  const opened = useRef(performance.now());
  const cardAt = useRef(0);
  const motif = critterSound(speciesId);
  const strong = findSpecies(speciesId)?.strong ?? "run";
  const colour = colourHex(speciesId, p.friend.colour);

  const onArrival = (next: ArrivalStep) => {
    setStep(next);
    if (next === "rustle") play("box-shake");
    if (next === "leap") {
      play("box-open");
      play("boing", { delay: 0.05 });
      playStinger("st-friend");
    }
    if (next === "land") play("step-soft");
    if (next === "done" && motif) play(motif, { delay: 0.1 });
  };
  const { stage, scene, no3d } = useFriendStage(
    { id: speciesId, name, speciesId, colour, stats },
    {
      framing,
      onArrival,
      onTap: () => {
        if (!card) return;
        scene.current?.act();
        if (motif) play(motif);
      },
    },
  );
  const showCard = () => {
    cardAt.current = performance.now();
    setCard(true);
  };
  useEffect(() => {
    if (step !== "done" || card) return;
    const id = setTimeout(
      showCard,
      no3d || document.documentElement.classList.contains("calm")
        ? 0
        : QUIRK_MS,
    );
    return () => clearTimeout(id);
  }, [step, card]);
  const skip = () => {
    if (performance.now() - opened.current < CALM_MS) return;
    if (step !== "land" && step !== "done") playStinger("st-friend");
    scene.current?.skip();
    showCard();
  };
  const done = () => {
    // A quick double tap must not skip the new friend.
    if (performance.now() - cardAt.current < CALM_MS) return;
    p.store.update((profile) => renameCritter(profile, speciesId, name));
    p.onDone();
  };
  useBack(p.store, card ? done : skip);
  const out = step === "land" || step === "done" || card;
  return (
    <Modal
      label="New friend"
      quiet
      class={`cd-win${card ? " named" : ""}`}
      behind={
        <>
          <div class="cd-stage shown" ref={stage} />
          {no3d && (
            <span class="cd-win-flat">
              <CritterFace speciesId={speciesId} colour={colour} />
            </span>
          )}
          {no3d && <Confetti />}
          {/* Nothing in the way of the leap. */}
          {step !== "leap" && (
            <h2 class="cd-win-title" key={out ? "out" : "in"}>
              {out ? "A new friend!" : "Who is it?"}
            </h2>
          )}
          {!card && (
            <button
              type="button"
              class="cd-win-skip"
              aria-label="Go on"
              data-sound="none"
              onClick={skip}
            />
          )}
        </>
      }
    >
      {card && (
        <div class="cd-win-card">
          {typing ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setTyping(false);
              }}
            >
              <input
                type="text"
                value={name}
                maxLength={MAX_NAME}
                aria-label="Name"
                autocomplete="off"
                enterkeyhint="done"
                ref={(at) => {
                  if (at && document.activeElement !== at) at.focus();
                }}
                onInput={(e) => setName(e.currentTarget.value)}
              />
            </form>
          ) : (
            <div class="cd-win-name">
              <h2>{name.trim() || findSpecies(speciesId)?.name}</h2>
              <Button
                size="round"
                icon="edit"
                label="Rename"
                onClick={() => setTyping(true)}
              />
            </div>
          )}
          <p>
            <span>the {kindOf(speciesId)}</span>
            <span class="cd-win-strong">
              <TerrainBadge terrain={strong} size={26} />
              {SKILL_NAMES[strong]}
              <Icon name="star" size={18} />
            </span>
          </p>
          <Button tone="green" size="big" hint onClick={done}>
            Hooray!
          </Button>
        </div>
      )}
    </Modal>
  );
}
