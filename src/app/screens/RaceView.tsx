import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { play } from "../../audio/effects";
import { finalFrom, perfectSpots, spotAt } from "../../core/cheers";
import { PLAYER_LANE } from "../../core/cups";
import { latestDash, positionAt } from "../../core/simulation";
import { Cheer } from "../../ui/Cheer";
import { EdgeFaces } from "../../ui/EdgeFaces";
import { FamilyCheer } from "../../ui/FamilyCheer";
import { Hud } from "../../ui/Hud";
import { buzz } from "../../ui/haptics";
import { Button, Modal } from "../../ui/kit";
import { drawAhead } from "../../ui/kit/portraits";
import type { RacePhase } from "../../ui/Overlay";
import { useContextLoss } from "../../ui/useContextLoss";
import { bestLane } from "../../view/family";
import { parseRaceOptions } from "../../view/raceOptions";
import { gadgetUseTimes } from "../../view/raceSounds";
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
/** The results wait no longer than this after your critter is home (ms). */
const HOME_MS = 3800;
/** Taps still under way at the line must not press "Results" (ms). */
const BUTTON_MS = 1000;

export function RaceView({ store, screen }: ScreenProps<"race">) {
  const stage = useRef<HTMLDivElement>(null);
  const scene = useRef<SceneHandle | null>(null);
  const hud = useRef<(() => void) | null>(null);
  const [run] = useState(() => createRaceRun(store, screen));
  const [phase, setPhase] = useState<RacePhase | "loading">("loading");
  const [count, setCount] = useState<string | null>(null);
  /** Your critter, or the best of the family, is over the line. */
  const [home, setHome] = useState(false);
  /** The "Results" button is there. */
  const [skippable, setSkippable] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const { track, entries } = run.result.input;
  const gadgetId = entries[PLAYER_LANE]?.gadget?.id;
  /** 1 once the scene was built again after the browser took its context. */
  const [rebuilt, setRebuilt] = useState(0);
  const [result, setResult] = useState(run.result);
  /** The first race ever shows how to cheer. */
  const [firstRace] = useState(() => store.profile?.racesRun === 0);
  const [failed, setFailed] = useState<unknown>(null);

  const showResults = () =>
    store.go({
      id: "results",
      settlement: run.settle(),
      // Stays until the podium is drawn.
      picture: scene.current?.picture(),
    });
  const last = useRef(showResults);
  last.current = showResults;

  useEffect(() => {
    const speed = raceSpeed(new URLSearchParams(location.search));
    let now: RacePhase | "loading" = "loading";
    let label: string | null = null;
    let heldSince = 0;
    let homeSince = 0;
    let lineAt = 0;
    let gadgets = 0;
    setSkippable(false);
    setHome(false);
    const enter = (next: RacePhase) => {
      now = next;
      setPhase(next);
      expose({ phase: next });
    };
    /** Paid and saved here: whatever comes after, the race counts. */
    const pay = () => {
      run.settle();
      enter("finished");
    };
    // Put away with a winner but not all home: it counts as it stands.
    const onHide = () => {
      if (document.hidden && lineAt && now === "racing") pay();
    };
    document.addEventListener("visibilitychange", onHide);
    const onFrame = (time: number) => {
      const s = scene.current;
      if (!s) return;
      if (now === "loading") enter("countdown");
      if (now === "countdown" && s.stage === "racing") {
        enter("racing");
        buzz("go");
      }
      if (now === "racing") {
        // One device for all: it only buzzes for a gadget of your own.
        const used = run.family
          ? 0
          : gadgetUseTimes(run.result, PLAYER_LANE).filter(
              (t) => s.raceTime >= t,
            ).length;
        if (used > gadgets) buzz("gadget");
        gadgets = used;
      }
      if (s.countdownLabel !== label) {
        label = s.countdownLabel;
        // "Go!" is for the scene, together with the music.
        if (label !== null && label !== "Go!") play("count");
        setCount(label);
      }
      if (now === "racing" && !lineAt && s.raceTime >= run.finishTime) {
        lineAt = time;
        setHome(true);
        buzz("finish");
      }
      // A family race goes on until the last of them is home: they still cheer.
      if (now === "racing" && s.raceTime >= run.lastHome) pay();
      if (lineAt && time - lineAt > BUTTON_MS / speed) setSkippable(true);
      if (now === "finished") {
        if (s.finished) heldSince ||= time;
        if (s.raceTime >= run.lastHome) homeSince ||= time;
        if (
          (heldSince && time - heldSince > HOLD_MS / speed) ||
          (homeSince && time - homeSince > HOME_MS / speed)
        )
          last.current();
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
          festival: run.festival,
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
      document.removeEventListener("visibilitychange", onHide);
      cancelAnimationFrame(wait);
      cancel();
      scene.current?.dispose();
      scene.current = null;
    };
  }, [run, rebuilt]);

  const over = phase === "finished";
  /** Whose finish it is: yours, or that of the best of the family. */
  const star = run.family
    ? bestLane(
        result,
        run.family.map((r) => r.lane),
      )
    : PLAYER_LANE;
  const spots = useMemo(() => perfectSpots(track), [track]);
  const stretch = useMemo(() => finalFrom(track), [track]);
  const getTime = () => scene.current?.raceTime ?? 0;
  /** Where a critter is now (metres). */
  const distOf = (lane: number) => positionAt(run.result, lane, getTime());
  const inSpot = (lane: number) => {
    const dist = distOf(lane);
    return dist > 0 && spotAt(spots, dist) !== null;
  };
  const inStretch = (lane: number) => distOf(lane) >= stretch;
  const latest = latestDash(result, PLAYER_LANE);
  const dash = (lane: number, time: number, sparks: number) => {
    if (!run.cheer(time, sparks, lane)) return false;
    scene.current?.swapResult(run.result);
    setResult(run.result);
    buzz("dash");
    return true;
  };
  // Once, the same race starts again; after that it goes to its results. Either
  // way it is paid at most once (see raceRun).
  useContextLoss(stage, () => {
    if (home || rebuilt) showResults();
    else {
      run.restart();
      setResult(run.result);
      setPhase("loading");
      setCount(null);
      setRebuilt(1);
    }
  });
  // The race waits behind the question, also when it was built again meanwhile.
  const waits = leaving && !home;
  useEffect(() => scene.current?.setPaused(waits), [waits, phase]);
  if (failed) throw failed;
  const leave = () => {
    if (phase === "racing") run.forfeit();
    store.go(parentOf(screen, store.profile) ?? { id: "home" });
  };
  const { profile } = store;
  const costsStreak =
    phase === "racing" && !!profile && endsStreak(screen.ref, profile);
  // Back asks first; when the question is open, or the race over, it goes on.
  useBack(store, () => (home ? showResults() : setLeaving(!leaving)));
  return (
    <div
      class={`cd-screen cd-race${over ? " over" : ""}`}
      style={{
        ...themeVars(track.theme),
        ...(run.family && { "--fam-n": run.family.length }),
      }}
    >
      <div class="cd-stage shown" ref={stage} />
      {(phase === "racing" || over) && (
        <Cheer
          getTime={getTime}
          dashes={run.dashes()}
          latest={latest}
          inSpot={() => inSpot(PLAYER_LANE)}
          inStretch={() => inStretch(PLAYER_LANE)}
          forShow={over || !!run.family}
          hint={firstRace}
          paused={waits}
          onTap={() => scene.current?.perk()}
          onDash={(time, sparks) => dash(PLAYER_LANE, time, sparks)}
        />
      )}
      {phase === "racing" && run.family && (
        <EdgeFaces result={result} players={run.family} getTime={getTime} />
      )}
      {(phase === "racing" || over) && (
        <Hud
          result={result}
          mine={star}
          players={run.family}
          getTime={getTime}
          subscribe={(cb) => {
            hud.current = cb;
            return () => {
              if (hud.current === cb) hud.current = null;
            };
          }}
        />
      )}
      {phase !== "loading" && run.family && (
        <FamilyCheer
          result={result}
          players={run.family}
          getTime={getTime}
          live={phase === "racing"}
          paused={waits}
          dashes={run.dashes}
          inSpot={inSpot}
          inStretch={inStretch}
          onTap={(lane) => scene.current?.perk(lane)}
          onDash={dash}
        />
      )}
      {count !== null && (
        <div class="count" key={count}>
          {count}
        </div>
      )}
      {home && skippable && (
        <Button
          tone="green"
          size="big"
          anyFinger
          class={`cd-skip${!run.family ? " low" : over ? " above" : " high"}`}
          hint
          onClick={showResults}
        >
          Results
        </Button>
      )}
      {!home && (
        <Button
          size="round"
          anyFinger
          class="cd-leave"
          icon="close"
          label="Leave the race"
          onClick={() => setLeaving(true)}
        />
      )}
      {waits && (
        <Modal label="Leave the race?">
          <h2>Leave the race?</h2>
          {costsStreak && <p>Your streak will end.</p>}
          <div class="cd-row">
            <Button tone="coral" anyFinger onClick={leave}>
              Leave
            </Button>
            <Button
              tone="green"
              class="grow"
              anyFinger
              onClick={() => setLeaving(false)}
            >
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
