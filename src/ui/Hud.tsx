import { useEffect, useRef, useState } from "preact/hooks";
import { play } from "../audio/effects";
import { isSilent, toggleSilence } from "../audio/mixer";
import type { RaceResult, SectionKind } from "../core/types";
import { isCalm } from "../view/calm";
import {
  type HudGadget,
  type HudRacer,
  type HudRival,
  type HudState,
  hudState,
  ordinal,
} from "../view/hudState";
import { overhead } from "../view/readout";
import { allFriends, type TeamSlot } from "../view/relay";
import { Face, KindIcon } from "./icons";
import { GadgetPic } from "./kit/portraits";
import "./hud.css";

export interface HudProps {
  result: RaceResult;
  mine: number;
  /** Family race: faces on the strip get a ring in the player's colour. */
  players?: readonly { lane: number; colour: string }[] | undefined;
  /** The race clock in seconds. */
  getTime: () => number;
  /** Called once per frame; returns an unsubscribe function. */
  subscribe: (cb: () => void) => () => void;
}

/** Dots move in steps of this share of the track (about half a pixel). */
const DOT_STEP = 0.002;

/** The boost bar shrinks in this many steps. */
const BAR_STEPS = 40;

/** Changes only when something the HUD draws changes. */
function signature(s: HudState): string {
  const g = s.gadget;
  return [
    s.place,
    s.finished ? 1 : 0,
    g ? `${g.used}${g.active ? "a" : ""}${Math.ceil(g.left * BAR_STEPS)}` : "-",
    ...s.racers.map((r) => `${Math.round(r.frac / DOT_STEP)}${r.speciesId}`),
    s.rival
      ? `${s.rival.lane}${s.rival.ahead ? "a" : "b"}${s.rival.gap.toFixed(1)}`
      : "-",
    s.photo ? 1 : 0,
    s.team?.findIndex((t) => t.on) ?? -1,
  ].join(",");
}

const SECTION_CLASS: Record<SectionKind, string> = {
  run: "run",
  swim: "swim",
  climb: "climb",
  glide: "glide",
};

function SoundIcon({ muted }: { muted: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="28"
      height="28"
      fill="none"
      stroke="#fff"
      stroke-width="2.2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <title>{muted ? "Sound off" : "Sound on"}</title>
      <path d="M4 9v6h4l5 4V5L8 9z" fill="#fff" />
      {muted ? (
        <path d="M17 9l5 6M22 9l-5 6" />
      ) : (
        <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" />
      )}
    </svg>
  );
}

function Pips({ gadget: g }: { gadget: HudGadget }) {
  return (
    <div class="pips">
      {Array.from({ length: g.uses }, (_, i) => (
        <span
          key={i}
          class={
            i < g.uses - g.used
              ? "pip full"
              : g.active && i === g.uses - g.used
                ? "pip now"
                : "pip"
          }
        />
      ))}
    </div>
  );
}

/** Floats over your critter while a use runs: a bar that drains, a burst. */
function Boost({ gadget: g }: { gadget: HudGadget }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Follows the critter every frame without drawing the HUD again.
    let id = 0;
    const follow = () => {
      const el = box.current;
      if (el) {
        // Kept on screen, and clear of the place and the card.
        const x = Math.min(0.8, Math.max(0.2, overhead.x));
        const y = Math.min(0.85, Math.max(0.24, overhead.y));
        el.style.left = `${x * 100}%`;
        el.style.top = `${y * 100}%`;
        el.style.visibility = overhead.shown ? "visible" : "hidden";
      }
      id = requestAnimationFrame(follow);
    };
    follow();
    return () => cancelAnimationFrame(id);
  }, []);
  return (
    <div class={`boost tier-${g.tier}`} ref={box}>
      <span class="boost-burst">
        <span>+{g.boost}%</span>
      </span>
      <div class="boost-bar">
        <span class="boost-pic">
          <GadgetPic id={g.id} />
        </span>
        <span class="boost-track">
          <span
            class="boost-fill"
            style={{
              width: `${(Math.ceil(g.left * BAR_STEPS) / BAR_STEPS) * 100}%`,
            }}
          />
        </span>
      </div>
    </div>
  );
}

function Runner({ racer: r }: { racer: HudRacer }) {
  return (
    <span
      class={`runner${r.mine ? " mine" : ""}${r.ring ? " ringed" : ""}`}
      style={{
        ...(r.ring ? { "--ring": r.ring } : {}),
        left: `${Math.round(r.frac / DOT_STEP) * DOT_STEP * 100}%`,
        "--fur": r.colour,
        zIndex: r.mine ? 9 : 1,
      }}
    >
      <Face speciesId={r.speciesId} colour={r.colour} hat={r.hat} />
    </span>
  );
}

/** Who is nearest, and how far: the arrow up is a rival ahead of you. */
function GapChip({ rival, racer }: { rival: HudRival; racer: HudRacer }) {
  return (
    <div class={`gap-chip${rival.ahead ? " ahead" : ""}`}>
      <span
        class={`gap-face${racer.ring ? " ringed" : ""}`}
        style={{ "--fur": racer.colour, "--ring": racer.ring }}
      >
        <Face
          speciesId={racer.speciesId}
          colour={racer.colour}
          hat={racer.hat}
        />
      </span>
      <svg viewBox="0 0 12 12" width="13" height="13" aria-hidden="true">
        <title>{rival.ahead ? "Ahead" : "Behind"}</title>
        <path
          d={rival.ahead ? "M6 1 11.500 10.500H.5z" : "M6 11 .5 1.500h11z"}
          fill="#fff"
        />
      </svg>
      {rival.gap.toFixed(1)} s
    </div>
  );
}

/** Your relay team in terrain order, the friend who races now lit. */
function TeamRow({ team }: { team: TeamSlot[] }) {
  return (
    <div class="team">
      {team.map((t) => (
        <span
          key={t.terrain}
          class={`friend ${t.terrain}${t.on ? " on" : ""}`}
          style={{ "--fur": t.colour }}
        >
          <Face speciesId={t.speciesId} colour={t.colour} hat={t.hat} />
        </span>
      ))}
    </div>
  );
}

export function Hud({ result, mine, players, getTime, subscribe }: HudProps) {
  const [state, setState] = useState<HudState>(() =>
    hudState(result, mine, getTime(), players),
  );
  const [muted, setMutedState] = useState(isSilent);
  const sig = useRef(signature(state));
  const nearest = useRef<number | null>(null);

  useEffect(() => {
    const tick = () => {
      const next = hudState(result, mine, getTime(), players, nearest.current);
      nearest.current = next.rival?.lane ?? null;
      const s = signature(next);
      if (s === sig.current) return;
      sig.current = s;
      setState(next);
    };
    tick();
    return subscribe(tick);
  }, [result, mine, players, getTime, subscribe]);

  const g = state.gadget;
  const rival = state.rival;
  const beside = rival && state.racers.find((r) => r.lane === rival.lane);
  const placeClass = state.place <= 3 ? `p${state.place}` : "p0";
  const [, number, suffix] = ordinal(state.place).match(/^(\d+)(.*)$/) ?? [];
  return (
    <div class="hud">
      <div class="hud-top">
        <div
          class={`place ${placeClass}${state.finished ? " final" : ""}`}
          key={`${state.place}${state.finished}`}
        >
          {number}
          <small>
            {suffix}
            {state.finished ? "!" : ""}
          </small>
        </div>
        {g && (
          <div
            class={`gadget tier-${g.tier}${g.active ? " active" : ""}${g.idle ? " idle" : ""}`}
          >
            <span class="gadget-pic">
              <GadgetPic id={g.id} />
            </span>
            <Pips gadget={g} />
          </div>
        )}
      </div>
      {rival && beside && <GapChip rival={rival} racer={beside} />}
      {state.photo && !isCalm() && <div class="photo">Photo finish!</div>}
      {g?.active && <Boost gadget={g} key={g.used} />}
      <button
        type="button"
        class="sound"
        aria-label="Sound"
        aria-pressed={muted}
        onClick={(e) => {
          // After a tap the space bar is for cheering again.
          if (e.detail > 0) e.currentTarget.blur();
          toggleSilence();
          setMutedState(isSilent());
          play("toggle-on");
        }}
      >
        <SoundIcon muted={muted} />
      </button>
      {state.team && !state.finished && <TeamRow team={state.team} />}
      <div class="strip">
        <div class="blocks">
          {state.sections.map((s) => (
            <div
              key={s.frac0}
              class={`block ${SECTION_CLASS[s.kind]}`}
              style={{ flexGrow: s.frac1 - s.frac0 }}
            >
              <KindIcon kind={s.kind} />
            </div>
          ))}
        </div>
        {state.racers.map((r) => (
          <Runner key={r.lane} racer={r} />
        ))}
      </div>
      {/* Drawn early, so that no face has to be drawn at a swap. Last, so
          that the faces on screen come first. */}
      <div hidden>
        {allFriends(result).map((c) => (
          <Face
            key={`${c.speciesId}${c.colour}${c.hat ?? ""}`}
            speciesId={c.speciesId}
            colour={c.colour}
            hat={c.hat}
          />
        ))}
      </div>
    </div>
  );
}
