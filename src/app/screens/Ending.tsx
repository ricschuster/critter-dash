import { useEffect, useRef, useState } from "preact/hooks";
import { play } from "../../audio/effects";
import { playStinger } from "../../audio/music";
import { activeOwned, toRaceCritter } from "../../core/profile";
import { markHintSeen } from "../../core/rewards";
import { Button, Icon } from "../../ui/kit";
import { MAX_SCENES, useContextLoss } from "../../ui/useContextLoss";
import { createEndingScene } from "../../view/endingScene";
import { ENDING_HINT } from "../hints";
import type { ScreenProps } from "./index";

/** The last cup is won: everyone on the podium, once per player. */
export function Ending({ store, profile }: ScreenProps<"ending">) {
  const stage = useRef<HTMLDivElement>(null);
  const scene = useRef<ReturnType<typeof createEndingScene> | null>(null);
  const [shown, setShown] = useState(false);
  /** Counts the scenes built: another after each lost context. */
  const [round, setRound] = useState(0);
  useEffect(() => {
    store.update((p) => markHintSeen(p, ENDING_HINT));
    playStinger("st-cup");
    play("cheer");
  }, []);
  useEffect(() => {
    const winner = activeOwned(profile);
    const all = [winner, ...profile.critters.filter((c) => c !== winner)];
    try {
      if (stage.current)
        scene.current = createEndingScene(
          stage.current,
          all.map((c) => toRaceCritter(profile, c)),
        );
    } catch {
      // No WebGL: the words still show, over a night sky.
    }
    setShown(true);
    return () => {
      scene.current?.dispose();
      scene.current = null;
    };
  }, [round]);
  useContextLoss(stage, () => {
    scene.current?.dispose();
    scene.current = null;
    // A frame comes only when the page is in sight again: the time to rebuild.
    if (round + 1 < MAX_SCENES)
      requestAnimationFrame(() => setRound(round + 1));
  });
  return (
    <div class="cd-screen cd-ending">
      <div class={`cd-stage${shown ? " shown" : ""}`} ref={stage} />
      <div class="cd-ending-words">
        <h1>You did it!</h1>
        <p>
          <Icon name="acorn" size={30} />
          The golden acorn is yours
        </p>
      </div>
      <Button
        tone="green"
        size="big"
        hint
        onClick={() => store.go({ id: "home" })}
      >
        Hooray!
      </Button>
    </div>
  );
}
