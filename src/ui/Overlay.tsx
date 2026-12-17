import { useEffect, useState } from "preact/hooks";

export type RacePhase = "waiting" | "countdown" | "racing" | "finished";

export function Overlay({
  showFps,
  subscribeFps,
  phase,
  seed,
  count,
  tappable,
  onTap,
}: {
  showFps: boolean;
  subscribeFps: (cb: (fps: number) => void) => void;
  phase: RacePhase;
  seed: number | null;
  /** Big countdown text: "3", "2", "1", "Go!" or null. */
  count: string | null;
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
      {count !== null && (
        <div class="count" key={count}>
          {count}
        </div>
      )}
      {tappable && (phase === "waiting" || phase === "finished") && (
        <button type="button" class="tap" onClick={onTap}>
          {phase === "waiting" ? "Tap to race" : "Tap to race again"}
        </button>
      )}
    </>
  );
}
