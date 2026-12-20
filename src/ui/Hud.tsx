import type { ComponentChildren } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import type { RaceResult, SectionKind } from "../core/types";
import { type HudState, hudState, ordinal } from "../view/hudState";
import { isMuted, setMuted } from "../view/sound";
import "./hud.css";

export interface HudProps {
  result: RaceResult;
  mine: number;
  /** The race clock in seconds. */
  getTime: () => number;
  /** Called once per frame; returns an unsubscribe function. */
  subscribe: (cb: () => void) => () => void;
}

/** Dots move in steps of this share of the track (about half a pixel). */
const DOT_STEP = 0.002;

/** Changes only when something the HUD draws changes. */
function signature(s: HudState): string {
  const g = s.gadget;
  return [
    s.place,
    s.finished ? 1 : 0,
    g ? `${g.used}${g.active ? "a" : ""}` : "-",
    ...s.racers.map((r) => Math.round(r.frac / DOT_STEP)),
  ].join(",");
}

const SECTION_CLASS: Record<SectionKind, string> = {
  run: "run",
  swim: "swim",
  climb: "climb",
  glide: "glide",
};

function KindIcon({ kind }: { kind: SectionKind }) {
  const common = {
    viewBox: "0 0 24 24",
    width: 18,
    height: 18,
    fill: "none",
    stroke: "#fff",
    "stroke-width": 2.2,
    "stroke-linecap": "round" as const,
    "stroke-linejoin": "round" as const,
    "aria-hidden": true,
  };
  switch (kind) {
    case "run":
      return (
        <svg {...common}>
          <title>Run</title>
          <ellipse cx="12" cy="16" rx="5" ry="4" fill="#fff" stroke="none" />
          <circle cx="5" cy="10" r="2" fill="#fff" stroke="none" />
          <circle cx="9.5" cy="5.5" r="2" fill="#fff" stroke="none" />
          <circle cx="14.5" cy="5.5" r="2" fill="#fff" stroke="none" />
          <circle cx="19" cy="10" r="2" fill="#fff" stroke="none" />
        </svg>
      );
    case "swim":
      return (
        <svg {...common}>
          <title>Swim</title>
          <path d="M2 9c2.5-3 5-3 7.5 0s5 3 7.5 0 3-2 5-1" />
          <path d="M2 16c2.5-3 5-3 7.5 0s5 3 7.5 0 3-2 5-1" />
        </svg>
      );
    case "climb":
      return (
        <svg {...common}>
          <title>Climb</title>
          <path d="M7 3c3 4 3 14 0 18M12 3c3 4 3 14 0 18M17 3c3 4 3 14 0 18" />
        </svg>
      );
    case "glide":
      return (
        <svg {...common}>
          <title>Glide</title>
          <path
            d="M2 15c4-1 6-5 10-9 4 4 6 8 10 9-3 1-6 0-10 4-4-4-7-3-10-4z"
            fill="#fff"
            stroke="none"
          />
        </svg>
      );
  }
}

/** A simple species face on a circle in the critter's colour. */
function Face({ speciesId, colour }: { speciesId: string; colour: string }) {
  let ears: ComponentChildren;
  if (speciesId === "fox")
    ears = (
      <>
        <path d="M4 12 5 2l7 6z M20 12 19 2l-7 6z" fill={colour} />
      </>
    );
  else if (speciesId === "flying-squirrel")
    ears = (
      <>
        <ellipse cx="6" cy="5" rx="3" ry="4" fill={colour} />
        <ellipse cx="18" cy="5" rx="3" ry="4" fill={colour} />
      </>
    );
  else
    ears = (
      <>
        <circle cx="5.5" cy="5.5" r="3" fill={colour} />
        <circle cx="18.5" cy="5.5" r="3" fill={colour} />
      </>
    );
  return (
    <svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true">
      <title>{speciesId}</title>
      <g stroke="#fff" stroke-width="1.2" stroke-linejoin="round">
        {ears}
        <circle cx="12" cy="13" r="9" fill={colour} />
      </g>
      <circle cx="8.8" cy="12" r="1.6" fill="#222" />
      <circle cx="15.2" cy="12" r="1.6" fill="#222" />
      <ellipse cx="12" cy="16.5" rx="1.8" ry="1.3" fill="#222" />
    </svg>
  );
}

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

export function Hud({ result, mine, getTime, subscribe }: HudProps) {
  const [state, setState] = useState<HudState>(() =>
    hudState(result, mine, getTime()),
  );
  const [muted, setMutedState] = useState(isMuted());
  const sig = useRef(signature(state));

  useEffect(() => {
    const tick = () => {
      const next = hudState(result, mine, getTime());
      const s = signature(next);
      if (s === sig.current) return;
      sig.current = s;
      setState(next);
    };
    tick();
    return subscribe(tick);
  }, [result, mine, getTime, subscribe]);

  const g = state.gadget;
  const placeClass = state.place <= 3 ? `p${state.place}` : "p0";
  const me = state.racers.find((r) => r.mine);
  return (
    <div class="hud">
      <div class="hud-top">
        <div
          class={`place ${placeClass}${state.finished ? " final" : ""}`}
          key={`${state.place}${state.finished}`}
        >
          {ordinal(state.place)}
          {state.finished ? "!" : ""}
        </div>
        {g && (
          <div
            class={`gadget${g.active ? " active" : ""}${g.idle ? " idle" : ""}`}
          >
            <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true">
              <title>Gadget</title>
              <circle
                cx="12"
                cy="12"
                r="8"
                fill="none"
                stroke="#ff7a59"
                stroke-width="5"
              />
              <path
                d="M12 4v16M4 12h16"
                stroke="#fff"
                stroke-width="2"
                opacity=".7"
              />
            </svg>
            <div class="pips">
              {Array.from({ length: g.uses }, (_, i) => (
                <span
                  // biome-ignore lint/suspicious/noArrayIndexKey: fixed list
                  key={i}
                  class={i < g.uses - g.used ? "pip full" : "pip"}
                />
              ))}
            </div>
          </div>
        )}
      </div>
      <button
        type="button"
        class="sound"
        aria-label="Sound"
        aria-pressed={muted}
        onClick={() => {
          setMuted(!muted);
          setMutedState(!muted);
        }}
      >
        <SoundIcon muted={muted} />
      </button>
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
        {state.racers
          .filter((r) => !r.mine)
          .map((r) => (
            <span
              key={r.lane}
              class="dot"
              style={{
                left: `${Math.round(r.frac / DOT_STEP) * DOT_STEP * 100}%`,
                background: r.colour,
              }}
            />
          ))}
        {me && (
          <span
            class="dot mine"
            style={{
              left: `${Math.round(me.frac / DOT_STEP) * DOT_STEP * 100}%`,
            }}
          >
            <Face speciesId={me.speciesId} colour={me.colour} />
          </span>
        )}
      </div>
    </div>
  );
}
