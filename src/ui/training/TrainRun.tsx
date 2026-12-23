/** One training run: the 3D scene, its HUD, and the end panel. */
import { useEffect, useRef, useState } from "preact/hooks";
import { play } from "../../audio/effects";
import { isSilent, toggleSilence } from "../../audio/mixer";
import type { Lesson, Stars } from "../../core/training";
import type { RunPlan } from "../../core/training/plan";
import type { PlayerKind } from "../../core/training/players";
import type { Critter, Terrain } from "../../core/types";
import {
  type CountLabel,
  createTrainingScene,
  type TrainingScene,
} from "../../view/trainingScene";
import { buzz } from "../haptics";
import { Button, Modal, SKILL_NAMES } from "../kit";
import { useContextLoss } from "../useContextLoss";
import { EndPanel, type TrainingGain } from "./EndPanel";
import { HandIcon, PlacePicture } from "./pictures";
import { SpecialCard } from "./SpecialCard";
import { StarBar, type StarBarHandle } from "./StarBar";
import "./training.css";

export interface TrainRunProps {
  terrain: Terrain;
  critter: Critter;
  seed: number;
  speed: number;
  bot: PlayerKind | null;
  /** Show the sliding hand until the player steers. */
  hint: boolean;
  onSteered: () => void;
  /** What this run is like; fixed when it starts. */
  plan: Pick<RunPlan, "level" | "world" | "special">;
  /** Who runs ahead in a chase. */
  friend: Critter | null;
  /** A twist of this terrain that is new: shown at its simplest, pointed out. */
  lesson: Lesson | null;
  /** The player has met it. */
  onTwist: (twist: Lesson) => void;
  /** Crossed the line: pays and saves the run, and says what it paid. */
  onFinish: (stars: Stars) => TrainingGain;
  /** The button that pulses at the end. */
  next: "again" | "done";
  onAgain: () => void;
  /** Over the line and done with it. */
  onDone: () => void;
  onLeave: () => void;
}

/** What pops up for an unbroken line of 10, 20 and 30 acorns. */
const CALLS = ["Nice!", "Super!", "Wow!"];
const CALL_MS = 1100;

interface Call {
  text: string;
  class: string;
  /** Where on the screen; a call for a line has its own place. */
  at?: { left: string; top: string };
}

/** One short word or number at a time; a new one takes the last one's place. */
function useCalls() {
  const [call, setCall] = useState<(Call & { id: number }) | null>(null);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const show = (next: Call) => {
    clearTimeout(timer.current);
    setCall((last) => ({ ...next, id: (last?.id ?? 0) + 1 }));
    timer.current = window.setTimeout(() => setCall(null), CALL_MS);
  };
  return [call, show] as const;
}

function SoundButton() {
  const [muted, setNow] = useState(isSilent);
  return (
    <button
      type="button"
      class="cd-btn white round tr-sound"
      aria-label="Sound"
      aria-pressed={!muted}
      onClick={() => {
        toggleSilence();
        setNow(isSilent());
        play("toggle-on");
      }}
    >
      <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
        <title>{muted ? "Sound off" : "Sound on"}</title>
        <path d="M3 9v6h4l6 5V4L7 9z" fill="currentColor" />
        <path
          d={
            muted
              ? "m16 9 6 6m0-6-6 6"
              : "M16 8.5c2 2 2 5 0 7M18.5 6c3.4 3.4 3.4 8.6 0 12"
          }
          fill="none"
          stroke="currentColor"
          stroke-width="2.4"
          stroke-linecap="round"
        />
      </svg>
    </button>
  );
}

export function TrainRun(p: TrainRunProps) {
  const stage = useRef<HTMLDivElement>(null);
  const bar = useRef<StarBarHandle>(null);
  const [ready, setReady] = useState(false);
  const [count, setCount] = useState<CountLabel | null>(null);
  const [points, setPoints] = useState(0);
  const [stars, setStars] = useState(0);
  const [steered, setSteered] = useState(!p.hint || p.bot !== null);
  const [gain, setGain] = useState<TrainingGain | null>(null);
  const [ended, setEnded] = useState<Stars | null>(null);
  // The scene lives for one run; it always calls the latest props.
  const props = useRef(p);
  props.current = p;

  const [line, showLine] = useCalls();
  const [ring, showRing] = useCalls();
  const [failed, setFailed] = useState<unknown>(null);
  const scene = useRef<TrainingScene | null>(null);
  /** The stars of a run that is over the line, and so paid. */
  const crossed = useRef<Stars | null>(null);
  /** The browser took the 3D context away before the line. */
  const [lost, setLost] = useState(false);

  useEffect(() => {
    const { terrain, critter, seed, speed, bot, lesson, plan, friend } =
      props.current;
    const follow = () => scene.current?.setPaused(document.hidden);
    // Two frames on, so the curtain is on screen while the world is built.
    let wait = requestAnimationFrame(() => {
      wait = requestAnimationFrame(() => {
        if (!stage.current) return;
        try {
          scene.current = createTrainingScene(stage.current, {
            terrain,
            critter,
            seed,
            speed,
            lesson,
            level: plan.level,
            world: plan.world,
            special: plan.special,
            friend,
            ...(bot && { bot }),
            onEvent(e) {
              switch (e.type) {
                case "count":
                  setReady(true);
                  setCount(e.label);
                  break;
                case "collect":
                  setPoints(e.points);
                  bar.current?.fly(e.x, e.y, e.points, e.worth > 1);
                  break;
                case "star":
                  setStars(e.star);
                  break;
                case "line":
                  showLine({
                    text: CALLS[e.level - 1] ?? "",
                    class: `tr-line l${e.level}`,
                  });
                  break;
                case "ring":
                  showRing({
                    text: `+${e.worth}`,
                    class: `tr-worth l${e.chain}`,
                    at: { left: `${e.x}px`, top: `${e.y}px` },
                  });
                  break;
                case "twist":
                  props.current.onTwist(e.twist);
                  break;
                case "bump":
                case "golden":
                  buzz(e.type);
                  break;
                case "steered":
                  setSteered(true);
                  props.current.onSteered();
                  break;
                case "finish":
                  crossed.current = e.stars;
                  setGain(props.current.onFinish(e.stars));
                  break;
              }
            },
            onDone: setEnded,
          });
        } catch (error) {
          // No 3D: the friendly page takes over.
          setFailed(error);
          return;
        }
        document.addEventListener("visibilitychange", follow);
        follow();
        if (import.meta.env.DEV)
          Object.assign(window, { __training: scene.current });
      });
    });
    return () => {
      cancelAnimationFrame(wait);
      document.removeEventListener("visibilitychange", follow);
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);
  useContextLoss(stage, () => {
    scene.current?.dispose();
    scene.current = null;
    setCount(null);
    // A paid run only misses its cheer; any other starts again.
    if (crossed.current !== null) setEnded(crossed.current);
    else setLost(true);
  });

  const { special } = p.plan;
  const counting = count !== null && points === 0;
  if (failed) throw failed;
  return (
    <div class={`cd-screen tr-run ${special ?? ""}`}>
      <div class="cd-stage shown tr-stage" ref={stage} />
      {ended === null && (
        <div class="tr-hud">
          <Button
            size="round"
            icon="close"
            label="Leave"
            class="tr-leave"
            onClick={p.onLeave}
          />
          <StarBar points={points} stars={stars} handle={bar} />
          <SoundButton />
        </div>
      )}
      {!steered && ready && gain === null && (
        <div class="tr-hand" role="img" aria-label="Slide or tap to steer">
          <i />
          <b />
          <b class="left" />
          <span>
            <HandIcon />
          </span>
        </div>
      )}
      {[line, ring].map(
        (c) =>
          c &&
          ended === null && (
            <div class={`tr-call ${c.class}`} style={c.at} key={c.class + c.id}>
              {c.text}
            </div>
          ),
      )}
      {count !== null && (
        <div class="count tr-count" key={count}>
          {count}
        </div>
      )}
      {ready && special && counting && (
        <SpecialCard special={special} friend={p.friend} class="tr-announce" />
      )}
      {ended !== null && gain && (
        <EndPanel
          terrain={p.terrain}
          stars={ended}
          gain={gain}
          next={p.next}
          onAgain={p.onAgain}
          onDone={p.onDone}
        />
      )}
      {lost && (
        <Modal label="The picture is gone">
          <h2>Oops, the picture is gone!</h2>
          <p>Nothing is lost. Let's start this run again.</p>
          <Button tone="green" size="big" icon="retry" hint onClick={p.onAgain}>
            Start again
          </Button>
        </Modal>
      )}
      {!ready && (
        <div class="cd-curtain tr-curtain">
          <PlacePicture
            terrain={p.terrain}
            world={p.plan.world}
            special={special}
          />
          <h1>{SKILL_NAMES[p.terrain]}</h1>
          {special && <SpecialCard special={special} friend={p.friend} />}
        </div>
      )}
    </div>
  );
}
