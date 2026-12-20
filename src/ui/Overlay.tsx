import { useEffect, useState } from "preact/hooks";
import { Hud, type HudProps } from "./Hud";
import { Menu, type MenuProps } from "./Menu";
import { Results, type ResultsProps } from "./Results";

export type RacePhase =
  "menu" | "countdown" | "racing" | "finished" | "results";

export function Overlay({
  showFps,
  subscribeFps,
  hud,
  menu,
  results,
  count,
  seed,
}: {
  showFps: boolean;
  subscribeFps: (cb: (fps: number) => void) => void;
  /** Race HUD inputs; null while it is hidden (fly-over, countdown, menu, results). */
  hud: HudProps | null;
  /** Test menu inputs; null when the menu is not showing. */
  menu: MenuProps | null;
  /** Results inputs; null when the results are not showing. */
  results: ResultsProps | null;
  /** Big countdown text: "3", "2", "1", "Go!" or null. */
  count: string | null;
  /** Small seed text during the countdown; null hides it. */
  seed: number | null;
}) {
  const [fps, setFps] = useState(0);
  useEffect(() => {
    if (showFps) subscribeFps(setFps);
  }, [showFps, subscribeFps]);
  return (
    <>
      {!hud && !menu && !results && <div class="title">Critter Dash</div>}
      {hud && <Hud {...hud} />}
      {showFps && <div class="fps">{fps} fps</div>}
      {seed !== null && !hud && !menu && !results && (
        <div class="seed">seed {seed}</div>
      )}
      {count !== null && (
        <div class="count" key={count}>
          {count}
        </div>
      )}
      {menu && <Menu {...menu} />}
      {results && <Results {...results} />}
    </>
  );
}
