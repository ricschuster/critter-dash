import type { ComponentType } from "preact";
import { useEffect, useLayoutEffect, useReducer } from "preact/hooks";
import { expose } from "./expose";
import { FpsMeter } from "./FpsMeter";
import { followHistory } from "./history";
import type { ScreenId } from "./screen";
import { SCREENS, type ScreenProps } from "./screens";
import type { GameStore } from "./store";
import "../ui/kit/tokens.css";
import "../ui/kit/kit.css";
import "./app.css";
import "./collect.css";

const showFps = new URLSearchParams(location.search).has("fps");

export function App({ store }: { store: GameStore }) {
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  useLayoutEffect(() => store.subscribe(() => redraw(undefined)), [store]);
  useEffect(() => followHistory(store), [store]);
  const { profile } = store;
  // Without a player there is only the players screen.
  const screen = profile ? store.screen : ({ id: "players" } as const);
  useEffect(() => {
    // The race reports its own phases; the results are the end of them.
    if (screen.id === "race") expose({ ready: true, screen: screen.id });
    else
      expose({
        ready: true,
        screen: screen.id,
        phase: screen.id === "results" ? "results" : "menu",
      });
  }, [screen.id]);
  const View = SCREENS[screen.id] as ComponentType<ScreenProps<ScreenId>>;
  return (
    <div class="cd-app">
      <View
        key={screen.id}
        store={store}
        screen={screen}
        // Only the players screen shows without a player, and it takes none.
        profile={profile as ScreenProps<ScreenId>["profile"]}
      />
      {showFps && <FpsMeter />}
    </div>
  );
}
