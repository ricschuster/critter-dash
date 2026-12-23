/**
 * Cheering: taps anywhere on the race pop a heart or a note at the finger and
 * fill the meter above the track strip; a full one is a cheer dash. In a golden
 * spot of the track it glows: a dash that starts there is a perfect one. The
 * third is the Final Dash: full and golden, it waits for the last stretch.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { acornSemitones, play } from "../audio/effects";
import { CHEER_MAX, canCheer, dashSeconds, isFinalNext } from "../core/cheers";
import {
  CHEER_TAPS,
  dashLeft,
  EMPTY_METER,
  fillAt,
  isLoaded,
  STILL_TAPPING,
  tapMeter,
} from "../view/cheerMeter";
import { overhead } from "../view/readout";
import { FinishFlag, Heart, SpotStar } from "./icons";
import "./cheer.css";

export interface CheerProps {
  /** The race clock in seconds. */
  getTime: () => number;
  /** Start times of the dashes so far. */
  dashes: readonly number[];
  /** The latest of them was a perfect one. */
  perfect: boolean;
  /** Your critter is where a dash is perfect. */
  inSpot: () => boolean;
  /** Your critter is where the Final Dash may start. */
  inStretch: () => boolean;
  /** Hearts only: a family race, or your critter is home. */
  forShow: boolean;
  /** Shows a hand until the player has got the idea. */
  hint: boolean;
  /** A question is open: the keyboard belongs to it. */
  paused: boolean;
  onTap: () => void;
  /** Asks for a dash now; false when there is none to be had. */
  onDash: (time: number) => boolean;
}

interface Pop {
  id: number;
  x: number;
  y: number;
  /** Which shape and colour, and the way it leans. */
  look: number;
}

/** Hearts on screen at once; the oldest makes room. */
const MAX_POPS = 14;
/** The hand goes after this many taps. */
const HINT_TAPS = 4;
const COLOURS = ["#ff5f8f", "#ffd23f", "#4fc3f7", "#7be07b", "#b57bee"];
/** Race seconds before the hand comes, clear of "Go!". */
const HINT_FROM = 0.8;

export function Cheer(p: CheerProps) {
  const [pops, setPops] = useState<Pop[]>([]);
  const [taps, setTaps] = useState(0);
  const count = useRef(0);
  const layer = useRef<HTMLDivElement>(null);
  const meter = useRef(EMPTY_METER);
  const now = useRef(p);
  now.current = p;

  const cheer = (x: number, y: number) => {
    const { getTime, dashes, perfect, forShow, inStretch, onTap, onDash } =
      now.current;
    const id = count.current++;
    setTaps(count.current);
    setPops((all) => [
      ...all.slice(1 - MAX_POPS),
      { id, x, y, look: (id * 7) % 10 },
    ]);
    onTap();
    let step = id % CHEER_TAPS;
    if (!forShow) {
      const time = getTime();
      const lasts = dashSeconds(perfect);
      const next = tapMeter(meter.current, dashes, time, lasts, inStretch());
      meter.current = next.meter;
      if (next.dash && onDash(time)) return;
      step = Math.round(next.meter.fill * CHEER_TAPS);
    }
    // Rises with the meter.
    play("acorn", { semitones: acornSemitones(step + 1), gain: 0.55 });
  };
  const latest = useRef(cheer);
  latest.current = cheer;

  // The last stretch begins under fingers that still tap: off it goes.
  useFrames(() => {
    const { getTime, dashes, forShow, inStretch, onDash } = now.current;
    if (forShow || !isLoaded(meter.current, dashes) || !inStretch()) return;
    const time = getTime();
    if (time - meter.current.at > STILL_TAPPING) return;
    if (onDash(time)) meter.current = EMPTY_METER;
  });

  // The race starts again after a lost picture: from an empty meter.
  useEffect(() => {
    if (p.dashes.length === 0) meter.current = EMPTY_METER;
  }, [p.dashes]);

  // There as soon as the layer is, so that no key is lost at "Go!".
  useLayoutEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== " " || now.current.paused) return;
      // A button in focus is pressed by the same key.
      if ((e.target as Element | null)?.closest?.("button, input")) return;
      e.preventDefault();
      if (e.repeat) return;
      const box = layer.current?.getBoundingClientRect();
      if (!box) return;
      const side = (count.current % 5) - 2;
      latest.current(
        overhead.x * box.width + side * 16,
        overhead.y * box.height,
      );
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: the whole race is the target; the space bar does the same
    <div
      class="cheer"
      ref={layer}
      onPointerDown={(e) => {
        const box = e.currentTarget.getBoundingClientRect();
        cheer(e.clientX - box.left, e.clientY - box.top);
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {!p.forShow && (
        <Meter
          getTime={p.getTime}
          dashes={p.dashes}
          perfect={p.perfect}
          inSpot={p.inSpot}
          inStretch={p.inStretch}
          meter={meter}
        />
      )}
      {!p.forShow && p.hint && p.dashes.length === 0 && taps < HINT_TAPS && (
        <Hand getTime={p.getTime} />
      )}
      {pops.map((pop) => (
        <span
          key={pop.id}
          class="cheer-pop"
          style={{
            left: `${pop.x}px`,
            top: `${pop.y}px`,
            color: COLOURS[pop.look % COLOURS.length],
            "--lean": `${(pop.look - 4.5) * 7}deg`,
            "--drift": `${(pop.look - 4.5) * 7}px`,
          }}
          onAnimationEnd={() =>
            setPops((all) => all.filter((o) => o.id !== pop.id))
          }
        >
          {pop.look % 3 === 1 ? <Note /> : <Heart size={46} />}
        </span>
      ))}
    </div>
  );
}

function Note() {
  return (
    <svg viewBox="0 0 24 24" width="46" height="46" aria-hidden="true">
      <title>Note</title>
      <path
        d="M9 3.5 20 1.5v14.2a3.8 3.3 0 1 1-3-3.2V6.6L12 7.5v10.7a3.8 3.3 0 1 1-3-3.2z"
        fill="currentColor"
      />
    </svg>
  );
}

/** Calls `draw` every frame, without drawing the page again. */
function useFrames(draw: () => void): void {
  const latest = useRef(draw);
  latest.current = draw;
  useEffect(() => {
    let id = 0;
    const next = () => {
      latest.current();
      id = requestAnimationFrame(next);
    };
    next();
    return () => cancelAnimationFrame(id);
  }, []);
}

/** Two hearts and a flag for the dashes left, a wide bar, and "Dash!" when one starts. */
function Meter(p: {
  getTime: () => number;
  dashes: readonly number[];
  perfect: boolean;
  inSpot: () => boolean;
  inStretch: () => boolean;
  meter: { current: typeof EMPTY_METER };
}) {
  const box = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLSpanElement>(null);
  useFrames(() => {
    if (!box.current || !fill.current) return;
    const time = p.getTime();
    const lasts = dashSeconds(p.perfect);
    const left = dashLeft(p.dashes, time, lasts);
    const share = left || fillAt(p.meter.current, p.dashes, time, lasts);
    fill.current.style.transform = `scaleX(${share.toFixed(3)})`;
    const { classList } = box.current;
    classList.toggle("dashing", left > 0);
    classList.toggle("spent", !left && p.dashes.length >= CHEER_MAX);
    // It never calls for what is not to be had yet.
    const near = p.inStretch();
    classList.toggle("golden", canCheer(p.dashes, time, near) && p.inSpot());
    const loaded = isLoaded(p.meter.current, p.dashes);
    classList.toggle("loaded", loaded);
    classList.toggle("now", loaded && near);
  });
  const left = CHEER_MAX - p.dashes.length;
  const last = isFinalNext(p.dashes);
  const final = left === 0;
  return (
    <>
      <div
        class={`cheer-meter${last ? " last" : ""}`}
        ref={box}
        data-left={left}
      >
        <span class="cheer-left">
          {Array.from({ length: CHEER_MAX }, (_, i) => (
            <span key={i} class={i >= CHEER_MAX - left ? "on" : ""}>
              {i === CHEER_MAX - 1 ? (
                <FinishFlag size={24} />
              ) : (
                <Heart size={24} />
              )}
            </span>
          ))}
        </span>
        <span class="cheer-track">
          <span class="cheer-fill" ref={fill} />
          <span class="cheer-star">
            <SpotStar size={30} />
          </span>
          {last && (
            <span class="cheer-flag">
              <FinishFlag size={38} />
            </span>
          )}
        </span>
      </div>
      {p.dashes.length > 0 && (
        <div
          class={`cheer-burst${p.perfect ? " perfect" : ""}${final ? " final" : ""}`}
          key={p.dashes.length}
        >
          {final && <i class="cheer-glow" />}
          <span>
            {final ? "Final Dash!" : p.perfect ? "Perfect!" : "Dash!"}
          </span>
        </div>
      )}
    </>
  );
}

/** Shows the tap, above the meter. */
function Hand({ getTime }: { getTime: () => number }) {
  const box = useRef<HTMLDivElement>(null);
  useFrames(() => {
    if (!box.current) return;
    const soon = getTime() < HINT_FROM;
    box.current.style.visibility = soon ? "hidden" : "visible";
  });
  return (
    <div class="cheer-hint" ref={box}>
      <span class="cheer-ring" />
      <svg viewBox="0 0 48 56" width="72" height="84" aria-hidden="true">
        <title>Tap to cheer</title>
        <path
          d="M17 5a4.6 4.6 0 0 1 9.200 0v17.500l2.200-1.300a4.200 4.200 0 0 1 5.400 1.700 4.300 4.300 0 0 1 5.300 2.300c3.400-.8 5.400 1.300 5.400 4.300v8.500C44.500 48 38 54 29.500 54c-7 0-11.200-3-14.500-8.500L6.500 32.500c-2.800-4.600 2.700-8 6-4.500l4.500 4.700z"
          fill="#fff"
          stroke="#3b2f4a"
          stroke-width="3"
          stroke-linejoin="round"
        />
      </svg>
      <b>Tap to cheer!</b>
    </div>
  );
}
