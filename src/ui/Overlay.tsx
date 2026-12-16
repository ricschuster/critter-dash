import { useEffect, useState } from "preact/hooks";

export type RacePhase = "waiting" | "racing" | "finished";

export function Overlay({
  showFps,
  subscribeFps,
  phase,
  seed,
  tappable,
  onTap,
}: {
  showFps: boolean;
  subscribeFps: (cb: (fps: number) => void) => void;
  phase: RacePhase;
  seed: number | null;
  /** False for the review cameras, which have no tap flow. */
  tappable: boolean;
  onTap: () => void;
}) {
  const [fps, setFps] = useState(0);
  useEffect(() => {
    if (showFps) subscribeFps(setFps);
  }, [showFps, subscribeFps]);
  return (
    <>
      <div class="title">Critter Dash</div>
      {showFps && <div class="fps">{fps} fps</div>}
      {seed !== null && phase !== "waiting" && (
        <div class="seed">seed {seed}</div>
      )}
      {tappable && phase !== "racing" && (
        <button type="button" class="tap" onClick={onTap}>
          {phase === "waiting" ? "Tap to race" : "Tap to race again"}
        </button>
      )}
    </>
  );
}
