/** Faces at the edge of the picture for those of the family who are outside it. */
import { useRef, useState } from "preact/hooks";
import { racerFor } from "../core/simulation";
import type { RaceResult } from "../core/types";
import { edgeFaces, type Frame, isOutside } from "../view/edge";
import type { HudPlayer } from "../view/hudState";
import { whereabouts } from "../view/readout";
import { useFrames } from "./frames";
import { Face } from "./icons";

/** Until all are off the line and the camera is in its place (race seconds). */
const FROM = 1.2;
/** Seconds a face takes to follow. */
const FOLLOW = 0.14;

/** The page is measured anew this often, as it may be turned (ms). */
const MEASURE_EVERY = 400;
/** From the edge of the screen to the middle of a face (pixels). */
const INSET = { phone: 38, tablet: 48 };
/** Clear of the round buttons at the top, which are in a row or a column. */
const TOP = { row: 92, column: 156 };
/** Above buttons in a row across the screen, where hearts pop up. */
const HEARTS = 50;

/** Where critters can be seen, and where the faces may sit. */
function measure(parent: Element) {
  const all = parent.getBoundingClientRect();
  const boxes = (css: string): Frame[] =>
    [...parent.querySelectorAll(css)].map((el) => {
      const r = el.getBoundingClientRect();
      const [left, top] = [r.left - all.left, r.top - all.top];
      return { left, top, right: left + r.width, bottom: all.height };
    });
  const strip = boxes(".strip")[0]?.top ?? all.height;
  const row = boxes(".fam")[0]?.top ?? strip;
  // On its side the buttons are in two corners, with the strip between them.
  const wide = all.width > all.height;
  const inset =
    INSET[Math.min(all.width, all.height) < 600 ? "phone" : "tablet"];
  const covers = wide ? boxes(".fam-side") : [];
  const bottom = wide ? strip : row;
  return {
    covers,
    picture: { left: 0, top: 0, right: all.width, bottom },
    frame: {
      left: inset,
      top: wide ? TOP.row : TOP.column,
      right: all.width - inset,
      bottom: bottom - (wide ? inset : HEARTS),
    },
  };
}

export function EdgeFaces({
  result,
  players,
  getTime,
}: {
  result: RaceResult;
  players: readonly HudPlayer[];
  getTime: () => number;
}) {
  const layer = useRef<HTMLDivElement>(null);
  /** In their order along the edge. */
  const order = useRef<number[]>([]);
  const shown = useRef(
    new Map<number, { x: number; y: number; cos: number; sin: number }>(),
  );
  const last = useRef(0);
  const room = useRef<ReturnType<typeof measure> | null>(null);
  const measured = useRef(0);
  const [out, setOut] = useState<number[]>([]);

  useFrames(() => {
    const el = layer.current;
    const parent = el?.parentElement;
    if (!el || !parent) return;
    const now = performance.now();
    const ease = 1 - Math.exp(-(now - last.current) / 1000 / FOLLOW);
    last.current = now;
    const time = getTime();
    if (!room.current || now - measured.current > MEASURE_EVERY) {
      room.current = measure(parent);
      measured.current = now;
    }
    const { picture, frame, covers } = room.current;
    const away =
      time < FROM
        ? []
        : players.flatMap(({ lane }) => {
            const at = whereabouts.get(lane);
            if (!at || time >= racerFor(result, lane).finishTime) return [];
            const p = {
              lane,
              x: at.x * parent.clientWidth,
              y: at.y * parent.clientHeight,
            };
            return isOutside(p, picture, shown.current.has(lane), covers)
              ? [p]
              : [];
          });
    const size = (el.firstElementChild as HTMLElement | null)?.offsetWidth;
    const faces = edgeFaces(
      away,
      frame,
      (size ?? 40) + 10,
      order.current,
      covers,
    );
    order.current = faces.map((f) => f.lane);
    const were = shown.current;
    shown.current = new Map(
      faces.map((f) => {
        const [cos, sin] = [Math.cos(f.angle), Math.sin(f.angle)];
        const was = were.get(f.lane) ?? { x: f.x, y: f.y, cos, sin };
        const to = (from: number, want: number) => from + (want - from) * ease;
        return [
          f.lane,
          {
            x: to(was.x, f.x),
            y: to(was.y, f.y),
            cos: to(was.cos, cos),
            sin: to(was.sin, sin),
          },
        ];
      }),
    );
    for (const face of el.children as Iterable<HTMLElement>) {
      const at = shown.current.get(Number(face.dataset.lane));
      if (!at) continue;
      const { x, y, cos, sin } = at;
      face.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      face.style.setProperty("--turn", `${Math.atan2(sin, cos).toFixed(3)}rad`);
    }
    const lanes = [...order.current].sort((a, b) => a - b);
    if (lanes.join() !== out.join()) setOut(lanes);
  });

  return (
    <div class="edge" ref={layer}>
      {out.map((lane) => {
        const player = players.find((p) => p.lane === lane);
        const critter = result.input.entries.find(
          (e) => e.lane === lane,
        )?.critter;
        const at = shown.current.get(lane);
        if (!player || !critter || !at) return null;
        return (
          <div
            key={lane}
            class="edge-face"
            data-lane={lane}
            style={{ "--ring": player.colour, "--fur": critter.colour }}
          >
            <svg viewBox="-34 -34 68 68" aria-hidden="true">
              <title>{`${player.name} is this way`}</title>
              <path
                d="M17 -13 33 0 17 13z"
                fill={player.colour}
                stroke="#fff"
                stroke-width="2.5"
                stroke-linejoin="round"
              />
            </svg>
            <span>
              <Face
                speciesId={critter.speciesId}
                colour={critter.colour}
                hat={critter.hat}
                wear={critter.wear}
              />
            </span>
          </div>
        );
      })}
    </div>
  );
}
