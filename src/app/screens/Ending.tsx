import { useEffect, useRef, useState } from "preact/hooks";
import { activeOwned, toRaceCritter } from "../../core/profile";
import { markHintSeen } from "../../core/rewards";
import { Button, Icon } from "../../ui/kit";
import { createEndingScene } from "../../view/endingScene";
import { cheer } from "../../view/sound";
import { ENDING_HINT } from "../hints";
import type { ScreenProps } from "./index";

/** The last cup is won: everyone on the podium, once per player. */
export function Ending({ store, profile }: ScreenProps<"ending">) {
  const stage = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    store.update((p) => markHintSeen(p, ENDING_HINT));
    cheer();
    const winner = activeOwned(profile);
    const all = [winner, ...profile.critters.filter((c) => c !== winner)];
    let scene: ReturnType<typeof createEndingScene> | null = null;
    try {
      if (stage.current)
        scene = createEndingScene(
          stage.current,
          all.map((c) => toRaceCritter(profile, c)),
        );
    } catch {
      // No WebGL: the words still show, over a night sky.
    }
    setShown(true);
    return () => scene?.dispose();
  }, []);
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
