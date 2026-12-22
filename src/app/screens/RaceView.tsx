import { useEffect, useRef, useState } from "preact/hooks";
import { play } from "../../audio/effects";
import { PLAYER_LANE } from "../../core/cups";
import { Hud } from "../../ui/Hud";
import { Button, Modal } from "../../ui/kit";
import { drawAhead } from "../../ui/kit/portraits";
import type { RacePhase } from "../../ui/Overlay";
import { useContextLoss } from "../../ui/useContextLoss";
import { parseRaceOptions } from "../../view/raceOptions";
import { allFaces } from "../../view/relay";
import { createScene, type SceneHandle } from "../../view/scene";
import { expose } from "../expose";
import { parentOf } from "../history";
import { raceSpeed } from "../options";
import { createRaceRun, endsStreak } from "../raceRun";
import { themeVars } from "../themeColours";
import { useBack } from "../useBack";
import type { ScreenProps } from "./index";

/** The usual race view; only the test page has URL options for it. */
const VIEW = parseRaceOptions("");
/** How long the last racer home stays on screen before the results (ms). */
const HOLD_MS = 1200;

export function RaceView({ store, screen }: ScreenProps<"race">) {
  const stage = useRef<HTMLDivElement>(null);
  const scene = useRef<SceneHandle | null>(null);
  const hud = useRef<(() => void) | null>(null);
  const [run] = useState(() => createRaceRun(store, screen));
  const [phase, setPhase] = useState<RacePhase | "loading">("loading");
  const [count, setCount] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);
  const { track, entries } = run.result.input;
  const gadgetId = entries[PLAYER_LANE]?.gadget?.id;
  /** 1 once the scene was built again after the browser took its context. */
  const [rebuilt, setRebuilt] = useState(0);
  const [failed, setFailed] = useState<unknown>(null);

  const showResults = () =>
    store.go({ id: "results", settlement: run.settle() });
  const last = useRef(showResults);
  last.current = showResults;

  useEffect(() => {
    const speed = raceSpeed(new URLSearchParams(location.search));
    let now: RacePhase | "loading" = "loading";
    let label: string | null = null;
    let heldSince = 0;
    const enter = (next: RacePhase) => {
      now = next;
      setPhase(next);
      expose({ phase: next });
    };
    const onFrame = (time: number) => {
      const s = scene.current;
      if (!s) return;
      if (now === "loading") enter("countdown");
      if (now === "countdown" && s.stage === "racing") enter("racing");
      if (s.countdownLabel !== label) {
        label = s.countdownLabel;
        // "Go!" is for the scene, together with the music.
        if (label !== null && label !== "Go!") play("count");
        setCount(label);
      }
      if (now === "racing" && s.raceTime >= run.finishTime) {
        // Paid and saved here: whatever comes after, the race counts.
        run.settle();
        enter("finished");
      }
      if (now === "finished" && s.finished) {
        heldSince ||= time;
        if (time - heldSince > HOLD_MS / speed) last.current();
      }
      hud.current?.();
    };
    // Two frames on, so that the curtain is on screen while the world is built.
    let cancel = () => {};
    let wait = requestAnimationFrame(() => {
      wait = requestAnimationFrame(() => {
        // Behind the curtain too, or the first seconds would miss faces.
        cancel = drawAhead(allFaces(run.result), gadgetId, build);
      });
    });
    const build = () => {
      if (!stage.current) return;
      let s: SceneHandle;
      try {
        s = createScene(stage.current, VIEW, {
          input: run.result.input,
          mine: PLAYER_LANE,
          ...(run.family && { players: run.family }),
          speed,
        });
      } catch (error) {
        // Seen before and gone now: the race still counts. Never seen: not.
        if (rebuilt) last.current();
        else setFailed(error);
        return;
      }
      scene.current = s;
      s.startCountdown(run.result);
      s.onFrame = onFrame;
    };
    return () => {
      cancelAnimationFrame(wait);
      cancel();
      scene.current?.dispose();
      scene.current = null;
    };
  }, [run, rebuilt]);

  const over = phase === "finished";
  // Once, the same race starts again; after that it goes to its results. Either
  // way it is paid at most once (see raceRun).
  useContextLoss(stage, () => {
    if (over || rebuilt) showResults();
    else {
      setPhase("loading");
      setCount(null);
      setRebuilt(1);
    }
  });
  if (failed) throw failed;
  const leave = () => {
    if (phase === "racing") run.forfeit();
    store.go(parentOf(screen, store.profile) ?? { id: "home" });
  };
  const { profile } = store;
  const costsStreak =
    phase === "racing" && !!profile && endsStreak(screen.ref, profile);
  // Back asks first; when the question is open, or the race over, it goes on.
  useBack(store, () => (over ? showResults() : setLeaving(!leaving)));
  return (
    <div class="cd-screen cd-race" style={themeVars(track.theme)}>
      <div class="cd-stage shown" ref={stage} />
      {(phase === "racing" || over) && (
        <Hud
          result={run.result}
          mine={PLAYER_LANE}
          players={run.family}
          getTime={() => scene.current?.raceTime ?? 0}
          subscribe={(cb) => {
            hud.current = cb;
            return () => {
              if (hud.current === cb) hud.current = null;
            };
          }}
        />
      )}
      {count !== null && (
        <div class="count" key={count}>
          {count}
        </div>
      )}
      {over ? (
        <Button
          tone="green"
          size="big"
          class="cd-skip"
          hint
          onClick={showResults}
        >
          Results
        </Button>
      ) : (
        <Button
          size="round"
          class="cd-leave"
          icon="close"
          label="Leave the race"
          onClick={() => setLeaving(true)}
        />
      )}
      {leaving && !over && (
        <Modal label="Leave the race?">
          <h2>Leave the race?</h2>
          {costsStreak && <p>Your streak will end.</p>}
          <div class="cd-row">
            <Button tone="coral" onClick={leave}>
              Leave
            </Button>
            <Button tone="green" class="grow" onClick={() => setLeaving(false)}>
              Keep racing
            </Button>
          </div>
        </Modal>
      )}
      {phase === "loading" && (
        <div class="cd-curtain">
          <h1>{track.name}</h1>
        </div>
      )}
    </div>
  );
}
