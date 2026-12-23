import type { ComponentType } from "preact";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useReducer,
} from "preact/hooks";
import { playMusic } from "../audio/music";
import { musicFor } from "../audio/screenMusic";
import { CloseTop } from "../ui/kit/Modal";
import { expose } from "./expose";
import { FpsMeter } from "./FpsMeter";
import { followAppBack, followHistory } from "./history";
import { screenReady } from "./loading";
import { NewVersion } from "./NewVersion";
import { inApp } from "./native";
import { SafeScreen } from "./SafeScreen";
import { SaveTrouble } from "./SaveTrouble";
import { StickerToast } from "./StickerToast";
import type { ScreenId } from "./screen";
import { SCREENS, type ScreenProps } from "./screens";
import type { GameStore } from "./store";
import "../ui/kit/tokens.css";
import "../ui/kit/kit.css";
import "./app.css";
import "./collect.css";
import "./modes.css";
import "./shell.css";
import "./album.css";
import "./payoff.css";
import "./collection.css";
import "./visitor.css";
import "./event.css";
import "./festival.css";
import "./tablet.css";

const showFps = new URLSearchParams(location.search).has("fps");

export function App({ store }: { store: GameStore }) {
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  useLayoutEffect(() => store.subscribe(() => redraw(undefined)), [store]);
  useEffect(
    () => (inApp() ? followAppBack(store) : followHistory(store)),
    [store],
  );
  const closeTop = useCallback(() => void store.closeTop(), [store]);
  const { profile } = store;
  // Without a player there are only the players screen and the settings.
  const screen =
    profile || store.screen.id === "settings"
      ? store.screen
      : ({ id: "players" } as const);
  useEffect(() => playMusic(musicFor(screen)), [screen.id]);
  useEffect(() => {
    // These two say so themselves, once their 3D scene has been drawn.
    if (screen.id !== "home" && screen.id !== "players") screenReady();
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
    <CloseTop.Provider value={closeTop}>
      <div class="cd-app">
        <SafeScreen key={screen.id} onHome={() => store.go({ id: "home" })}>
          <View
            store={store}
            screen={screen}
            // The screens that show without a player take none.
            profile={profile as ScreenProps<ScreenId>["profile"]}
          />
        </SafeScreen>
        {/* Starting a new version would lose what could not be saved. */}
        {(screen.id === "home" || screen.id === "players") &&
          (store.trouble ? <SaveTrouble store={store} /> : <NewVersion />)}
        <StickerToast store={store} />
        {showFps && <FpsMeter />}
      </div>
    </CloseTop.Provider>
  );
}
