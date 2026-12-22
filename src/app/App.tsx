import type { ComponentType } from "preact";
import { useEffect, useLayoutEffect, useReducer } from "preact/hooks";
import { expose } from "./expose";
import { FpsMeter } from "./FpsMeter";
import { followHistory } from "./history";
import { NewVersion } from "./NewVersion";
import { SafeScreen } from "./SafeScreen";
import type { ScreenId } from "./screen";
import { SCREENS, type ScreenProps } from "./screens";
import type { GameStore } from "./store";
import "../ui/kit/tokens.css";
import "../ui/kit/kit.css";
import "./app.css";
import "./collect.css";
import "./modes.css";
import "./shell.css";

const showFps = new URLSearchParams(location.search).has("fps");

export function App({ store }: { store: GameStore }) {
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  useLayoutEffect(() => store.subscribe(() => redraw(undefined)), [store]);
  useEffect(() => followHistory(store), [store]);
  const { profile } = store;
  // Without a player there are only the players screen and the settings.
  const screen =
    profile || store.screen.id === "settings"
      ? store.screen
      : ({ id: "players" } as const);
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
      <SafeScreen key={screen.id} onHome={() => store.go({ id: "home" })}>
        <View
          store={store}
          screen={screen}
          // The screens that show without a player take none.
          profile={profile as ScreenProps<ScreenId>["profile"]}
        />
      </SafeScreen>
      {(screen.id === "home" || screen.id === "players") && <NewVersion />}
      {showFps && <FpsMeter />}
    </div>
  );
}
