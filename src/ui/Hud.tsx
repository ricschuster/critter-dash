import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { play } from "../audio/effects";
import { isSilent, toggleSilence } from "../audio/mixer";
import type { RaceResult, SectionKind } from "../core/types";
import { isCalm } from "../view/calm";
import {
  type FamilyFace,
  familyRow,
  type HudGadget,
  type HudPlayer,
  type HudQuirk,
  type HudRacer,
  type HudRival,
  type HudState,
  hudFinal,
  hudSpots,
  hudState,
  ordinal,
} from "../view/hudState";
import { createPassWatch, type Pass, type PassWatch } from "../view/passes";
import { overhead } from "../view/readout";
import { allFriends, type TeamSlot } from "../view/relay";
import { Face, FinishFlag, KindIcon, SpotStar } from "./icons";
import { GadgetPic } from "./kit/portraits";
import "./hud.css";

export interface HudProps {
  result: RaceResult;
  mine: number;
  /**
   * Family race: a row of their faces takes the place of your own rank, gap and
   * gadget. `mine` is then the one whose finish it is, the best of them.
   */
  players?: readonly HudPlayer[] | undefined;
  /** The race clock in seconds. */
  getTime: () => number;
  /** Called once per frame; returns an unsubscribe function. */
  subscribe: (cb: () => void) => () => void;
}

/** Dots move in steps of this share of the track (about half a pixel). */
const DOT_STEP = 0.002;

/** The boost bar shrinks in this many steps. */
const BAR_STEPS = 40;
/** Race seconds an overtake shows, and taking the lead. */
const PASS_SHOWS = 1.3;
const FIRST_SHOWS = 1.9;

/** Changes only when something the HUD draws changes. */
function signature(s: HudState): string {
  const g = s.gadget;
  return [
    s.place,
    s.finished ? 1 : 0,
    g ? `${g.used}${g.active ? "a" : ""}${Math.ceil(g.left * BAR_STEPS)}` : "-",
    ...s.racers.map((r) => `${Math.round(r.frac / DOT_STEP)}${r.speciesId}`),
    s.rival
      ? `${s.rival.lane}${s.rival.ahead ? "a" : "b"}${s.rival.neck ? "n" : s.rival.gap.toFixed(1)}`
      : "-",
    s.quirk?.time ?? "-",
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

/** The name of your quirk in a bubble over your critter, which it never covers. */
function QuirkBubble({ quirk: q }: { quirk: HudQuirk }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Follows the critter every frame without drawing the HUD again.
    let id = 0;
    const follow = () => {
      const el = box.current;
      if (el) {
        const x = Math.min(0.72, Math.max(0.28, overhead.x));
        const y = Math.min(0.85, Math.max(0.2, overhead.y));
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
    <div class={`quirk-bubble${q.helpful ? "" : " silly"}`} ref={box}>
      <span>{q.name}!</span>
    </div>
  );
}

/**
 * An overtake: the other face with an arrow, up for you or gently down. Taking
 * the lead gets a crown and words.
 */
function PassCard({ pass, racer }: { pass: Pass; racer: HudRacer }) {
  const kind = pass.first ? " first" : pass.up ? " up" : " down";
  return (
    <div class={`pass${kind}`}>
      {pass.first && (
        <svg viewBox="0 0 48 34" width="58" height="41" aria-hidden="true">
          <title>First</title>
          <path
            d="M4 30 2 8l12 9L24 3l10 14 12-9-2 22z"
            fill="#ffd23f"
            stroke="#3b2f4a"
            stroke-width="3.500"
            stroke-linejoin="round"
          />
        </svg>
      )}
      {pass.first ? (
        <b>You lead!</b>
      ) : (
        <span class="pass-pill">
          <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true">
            <title>{pass.up ? "You passed" : "Passed you"}</title>
            <path
              d={
                pass.up ? "M12 2 22 13h-6v9H8v-9H2z" : "M12 22 2 11h6V2h8v9h6z"
              }
              fill="#fff"
            />
          </svg>
          <span class="pass-face" style={{ "--fur": racer.colour }}>
            <Face
              speciesId={racer.speciesId}
              colour={racer.colour}
              hat={racer.hat}
            />
          </span>
        </span>
      )}
    </div>
  );
}

function Runner({ racer: r, lead }: { racer: HudRacer; lead: boolean }) {
  return (
    <span
      class={`runner${r.mine ? " mine" : ""}${r.ring ? " ringed" : ""}`}
      style={{
        ...(r.ring ? { "--ring": r.ring } : {}),
        left: `${Math.round(r.frac / DOT_STEP) * DOT_STEP * 100}%`,
        "--fur": r.colour,
        zIndex: r.mine || lead ? 9 : r.ring ? 5 : 1,
      }}
    >
      <Face speciesId={r.speciesId} colour={r.colour} hat={r.hat} />
    </span>
  );
}

/** Who to catch, or who is after you: the arrow up is a rival ahead of you. */
function GapChip({ rival, racer }: { rival: HudRival; racer: HudRacer }) {
  return (
    <div
      class={`gap-chip${rival.ahead ? " ahead" : ""}${rival.neck ? " neck" : ""}`}
    >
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
      {rival.neck ? "Neck and neck!" : `${rival.gap.toFixed(1)} s`}
    </div>
  );
}

/** The family in race order: faces trade places as they overtake. */
function FamilyRow({ row, racers }: { row: FamilyFace[]; racers: HudRacer[] }) {
  return (
    <div class="family-row" style={{ "--n": row.length }}>
      {/* Always the same order here, so that each face can glide. */}
      {[...row]
        .sort((a, b) => a.lane - b.lane)
        .map((f) => {
          const racer = racers.find((r) => r.lane === f.lane);
          return (
            <div
              key={f.lane}
              class={`family-face${f.home ? " home" : ""}`}
              data-lane={f.lane}
              data-place={f.place}
              style={{
                "--i": row.indexOf(f),
                "--ring": f.colour,
                "--fur": racer?.colour,
              }}
            >
              <span class="family-pic">
                {racer && (
                  <Face
                    speciesId={racer.speciesId}
                    colour={racer.colour}
                    hat={racer.hat}
                  />
                )}
                {f.home && (
                  <span class="family-flag">
                    <FinishFlag size={22} />
                  </span>
                )}
              </span>
              <b
                class={`family-place${f.place <= 3 ? ` p${f.place}` : ""}`}
                key={f.place}
              >
                {f.place}
              </b>
              <span class="family-name">{f.name}</span>
            </div>
          );
        })}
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
  const together = !!players?.length;
  const [row, setRow] = useState<FamilyFace[]>([]);
  const sig = useRef(signature(state));
  const neck = useRef(false);
  const watch = useRef<PassWatch | null>(null);
  watch.current ??= createPassWatch(mine);
  const [pass, setPass] = useState<Pass | null>(null);
  const spots = useMemo(() => hudSpots(result), [result.input.track]);
  const final = useMemo(() => hudFinal(result), [result.input.track]);

  useEffect(() => {
    const tick = () => {
      const time = getTime();
      if (players?.length)
        setRow((was) => {
          const now = familyRow(result, players, time);
          const same = now.every((f, i) => {
            const old = was[i];
            const { lane, place, home } = f;
            return (
              old?.lane === lane && old.place === place && old.home === home
            );
          });
          return same ? was : now;
        });
      const next = hudState(result, mine, time, players, neck.current);
      neck.current = next.rival?.neck ?? false;
      const news = players?.length
        ? null
        : (watch.current?.update(result, time) ?? null);
      setPass((was) => {
        // A big moment is not cut short by the next small one.
        const shows = was?.first ? FIRST_SHOWS : PASS_SHOWS;
        const over = !was || time > was.time + shows || time < was.time;
        // Nor does it stay when the lead is lost again.
        const lost = was?.first && next.place > 1;
        if (news && (over || !was.first || news.first || lost)) return news;
        return over || lost || next.finished ? null : was;
      });
      const s = signature(next);
      if (s === sig.current) return;
      sig.current = s;
      setState(next);
    };
    tick();
    return subscribe(tick);
  }, [result, mine, players, getTime, subscribe]);

  const g = together ? null : state.gadget;
  const rival = together ? null : state.rival;
  const beside = rival && state.racers.find((r) => r.lane === rival.lane);
  const passed = pass && state.racers.find((r) => r.lane === pass.lane);
  // The camera takes a close look now, so the rest makes room.
  const home = state.finished && !together;
  const placeClass = state.place <= 3 ? `p${state.place}` : "p0";
  const [, number, suffix] = ordinal(state.place).match(/^(\d+)(.*)$/) ?? [];
  return (
    <div class={`hud${home ? " home" : ""}`}>
      {together && <FamilyRow row={row} racers={state.racers} />}
      <div class="hud-top">
        {!together && (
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
        )}
        {g && (
          <div
            class={`gadget tier-${g.tier}${g.active ? " active" : ""}${g.idle ? " idle" : ""}`}
          >
            <span class="gadget-pic">
              <GadgetPic id={g.id} />
            </span>
            <Pips gadget={g} />
            {g.active && (
              <span class="boost-track">
                <span
                  class="boost-fill"
                  style={{
                    width: `${(Math.ceil(g.left * BAR_STEPS) / BAR_STEPS) * 100}%`,
                  }}
                />
              </span>
            )}
            {g.active && (
              <span class="boost-burst" key={g.used}>
                <span>+{g.boost}%</span>
              </span>
            )}
          </div>
        )}
      </div>
      {rival && beside && <GapChip rival={rival} racer={beside} />}
      {state.photo && !isCalm() && <div class="photo">Photo finish!</div>}
      {pass && passed && (
        <PassCard pass={pass} racer={passed} key={pass.time} />
      )}
      {state.quirk && !together && (
        <QuirkBubble quirk={state.quirk} key={state.quirk.time} />
      )}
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
        {(together ? [] : spots).map((s) => (
          <span
            key={s.frac0}
            class="spot"
            style={{
              left: `${s.frac0 * 100}%`,
              width: `${(s.frac1 - s.frac0) * 100}%`,
            }}
          >
            <SpotStar />
          </span>
        ))}
        {!together && (
          <span class="final-flag" style={{ left: `${final * 100}%` }}>
            <FinishFlag />
          </span>
        )}
        {state.racers.map((r) => (
          <Runner
            key={r.lane}
            racer={r}
            lead={together && r.lane === row[0]?.lane}
          />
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
