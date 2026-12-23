/**
 * A family race: a cheer button for every player (docs/design/
 * 10_release_quality.md, T3), in the order of the lanes. Each works by itself,
 * so many fingers may tap at once. It says all there is to know about its
 * player: colour, critter, name, place, dashes left and how full the meter is.
 */
import { useEffect, useRef, useState } from "preact/hooks";
import { acornSemitones, play } from "../audio/effects";
import { CHEER_MAX, canCheer, isFinalNext } from "../core/cheers";
import { latestDash, racerFor } from "../core/simulation";
import type { Critter, RaceResult } from "../core/types";
import { dashLeft, fillAt, isLoaded } from "../view/cheerMeter";
import { type FamilyFace, familyRow, type HudPlayer } from "../view/hudState";
import { HandPic, lightSparks, Sparks } from "./Cheer";
import { useCheerer } from "./cheerer";
import { useFrames } from "./frames";
import { Face, FinishFlag, Heart } from "./icons";
import "./familyCheer.css";

export interface FamilyCheerProps {
  result: RaceResult;
  players: readonly HudPlayer[];
  /** The race clock in seconds. */
  getTime: () => number;
  /** After "Go!" and before the race is paid. Until then a tap is a hello. */
  live: boolean;
  /** A question is open: nothing happens. */
  paused: boolean;
  dashes: (lane: number) => readonly number[];
  /** The critter in a lane is where a dash is perfect. */
  inSpot: (lane: number) => boolean;
  /** The critter in a lane is where the Final Dash may start. */
  inStretch: (lane: number) => boolean;
  onTap: (lane: number) => void;
  onDash: (lane: number, time: number, sparks: number) => boolean;
}

/** Hearts over one button at once. */
const MAX_POPS = 4;
/** The little hand goes by itself after this many race seconds. */
const HINT_UNTIL = 7;

export function FamilyCheer(p: FamilyCheerProps) {
  const [row, setRow] = useState<FamilyFace[]>([]);
  useFrames(() => {
    const next = familyRow(p.result, p.players, p.getTime());
    const same =
      next.length === row.length &&
      next.every(
        (f, i) =>
          row[i]?.lane === f.lane &&
          row[i]?.place === f.place &&
          row[i]?.home === f.home,
      );
    if (!same) setRow(next);
  });
  const players = [...p.players].sort((a, b) => a.lane - b.lane);
  const left = Math.ceil(players.length / 2);
  const button = (player: HudPlayer) => (
    <CheerButton
      key={player.lane}
      race={p}
      player={player}
      face={row.find((f) => f.lane === player.lane)}
    />
  );
  return (
    <div class="fam">
      <div class="fam-side">{players.slice(0, left).map(button)}</div>
      <div class="fam-side">{players.slice(left).map(button)}</div>
    </div>
  );
}

function CheerButton({
  race,
  player: { lane, name, colour },
  face,
}: {
  race: FamilyCheerProps;
  player: HudPlayer;
  face: FamilyFace | undefined;
}) {
  const { result, getTime, live, paused } = race;
  const [pops, setPops] = useState<number[]>([]);
  const [tapped, setTapped] = useState(false);
  const count = useRef(0);
  const lit = useRef(0);
  const button = useRef<HTMLButtonElement>(null);
  const home = face?.home ?? false;
  const dashes = race.dashes(lane);
  const dash = latestDash(result, lane);
  const inSpot = () => race.inSpot(lane);
  const inStretch = () => race.inStretch(lane);
  const active = live && !paused && !home;
  const cheerer = useCheerer(
    {
      getTime,
      dashes,
      latest: dash,
      inSpot,
      inStretch,
      onDash: (time, sparks) => race.onDash(lane, time, sparks),
    },
    active,
  );

  useFrames(() => {
    const el = button.current;
    if (!el) return;
    const time = getTime();
    const left = dashLeft(dashes, time, dash?.seconds);
    const meter = cheerer.meter.current;
    const fill = left || fillAt(meter, dashes, time, dash?.seconds);
    el.style.setProperty("--fill", home ? "0" : fill.toFixed(3));
    const near = inStretch();
    const loaded = !home && isLoaded(meter, dashes);
    const { classList } = el;
    classList.toggle("dashing", !home && left > 0);
    classList.toggle(
      "golden",
      active && canCheer(dashes, time, near) && inSpot(),
    );
    classList.toggle("loaded", loaded);
    classList.toggle("now", loaded && near);
    classList.toggle("hint", !tapped && time < HINT_UNTIL);
    lightSparks(el, meter, lit);
  });

  const tap = () => {
    if (paused) return;
    const id = count.current++;
    setTapped(true);
    setPops((all) => [...all.slice(1 - MAX_POPS), id]);
    race.onTap(lane);
    // Pressed down at every tap, also at the fastest.
    button.current
      ?.querySelector(".fam-dial")
      ?.animate([{ transform: "scale(0.86)" }, { transform: "scale(1)" }], 160);
    const step = active ? cheerer.tap() : id % 3;
    if (step === null) return;
    play("acorn", { semitones: acornSemitones(step + 1), gain: 0.4 });
  };

  const left = CHEER_MAX - dashes.length;
  const critter = result.input.entries.find((e) => e.lane === lane)
    ?.critter as Critter;
  const place = home ? racerFor(result, lane).place : face?.place;
  return (
    <button
      type="button"
      class={`fam-btn${home ? " home" : ""}${isFinalNext(dashes) ? " last" : ""}${left ? "" : " spent"}`}
      ref={button}
      data-lane={lane}
      data-left={left}
      data-place={place}
      aria-label={`Cheer for ${name}`}
      style={{ "--ring": colour, "--fur": critter.colour }}
      // At the touch itself: a click comes late, and only for the first finger.
      onPointerDown={tap}
      onKeyDown={(e) => {
        if (e.key !== " " && e.key !== "Enter") return;
        e.preventDefault();
        if (!e.repeat) tap();
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <span class="fam-dial">
        <span class="fam-pic">
          <Face
            speciesId={critter.speciesId}
            colour={critter.colour}
            hat={critter.hat}
            wear={critter.wear}
          />
        </span>
        <span class="fam-flag">
          <FinishFlag size={26} />
        </span>
      </span>
      {(live || home) && place !== undefined && (
        <b class={`fam-place${place <= 3 ? ` p${place}` : ""}`} key={place}>
          {place}
        </b>
      )}
      <span class="fam-left">
        <span class="fam-hearts">
          {Array.from({ length: CHEER_MAX }, (_, i) => (
            <span key={i} class={i >= CHEER_MAX - left ? "on" : ""}>
              {i === CHEER_MAX - 1 ? (
                <FinishFlag size={14} />
              ) : (
                <Heart size={14} />
              )}
            </span>
          ))}
        </span>
        <Sparks />
      </span>
      <span class="fam-name" style={{ "--letters": name.length || 1 }}>
        {name}
      </span>
      {dash && !home && (
        <Burst key={dashes.length} final={left === 0} perfect={dash.perfect} />
      )}
      {pops.map((id) => (
        <span
          key={id}
          class="fam-pop"
          style={{ "--lean": `${((id * 7) % 5) * 9 - 18}px` }}
          onAnimationEnd={() => setPops((all) => all.filter((o) => o !== id))}
        >
          <Heart size={30} />
        </span>
      ))}
      <span class="fam-hand">
        <HandPic width={30} />
      </span>
    </button>
  );
}

/** Words over the button of whoever dashes; gone after a moment. */
function Burst({ final, perfect }: { final: boolean; perfect: boolean }) {
  const [over, setOver] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setOver(true), 1500);
    return () => clearTimeout(id);
  }, []);
  if (over) return null;
  return (
    <span class={`fam-burst${final ? " final" : ""}`}>
      {final ? "Final Dash!" : perfect ? "Perfect!" : "Dash!"}
    </span>
  );
}
