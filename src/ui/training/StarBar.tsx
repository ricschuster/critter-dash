/** The star bar, and the acorns that fly into it. */

import type { Ref } from "preact";
import { useImperativeHandle, useRef } from "preact/hooks";
import { STAR_MARKS } from "../../core/training";
import { Star } from "../kit";
import { AcornIcon } from "./pictures";

/** Points at the full end of the bar: all of a course. */
const FULL = 100;
/** Acorns that can be in the air at once. */
const FLYERS = 12;
const FLIGHT_MS = 420;

export interface StarBarHandle {
  /** Sends an acorn from a place on the screen to the end of the bar. */
  fly(x: number, y: number, points: number, golden: boolean): void;
}

export function StarBar(p: {
  points: number;
  stars: number;
  handle: Ref<StarBarHandle>;
}) {
  const track = useRef<HTMLDivElement>(null);
  const flyers = useRef<(HTMLSpanElement | null)[]>([]);
  const next = useRef(0);
  useImperativeHandle(p.handle, () => ({
    fly(x, y, points, golden) {
      const el = flyers.current[next.current];
      const box = track.current?.getBoundingClientRect();
      next.current = (next.current + 1) % FLYERS;
      if (!el || !box) return;
      const tx = box.left + (box.width * Math.min(points, FULL)) / FULL;
      const ty = box.top + box.height / 2;
      const at = (px: number, py: number, s: number) =>
        `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) scale(${s})`;
      const size = golden ? 1.7 : 1;
      el.classList.toggle("gold", golden);
      el.getAnimations().forEach((a) => {
        a.cancel();
      });
      el.animate(
        [
          { transform: at(x, y, size), opacity: 1 },
          {
            transform: at(x + (tx - x) * 0.1, y + (ty - y) * 0.12, size * 1.35),
            opacity: 1,
            offset: 0.22,
            easing: "cubic-bezier(.45,0,.75,.6)",
          },
          { transform: at(tx, ty, 0.6), opacity: 1 },
        ],
        { duration: golden ? FLIGHT_MS * 1.3 : FLIGHT_MS, easing: "ease-out" },
      );
    },
  }));
  return (
    <>
      <div
        class="tr-star-bar"
        role="img"
        aria-label={`${p.points} points, ${p.stars} stars`}
      >
        <div class="tr-star-track" ref={track}>
          <span
            class="tr-star-fill"
            style={{ transform: `scaleX(${Math.min(1, p.points / FULL)})` }}
          />
        </div>
        {STAR_MARKS.map((mark, i) => (
          <span
            key={mark}
            class={`tr-mark${i < p.stars ? " on" : ""}`}
            style={{ left: `${(mark / FULL) * 100}%` }}
          >
            <Star on={i < p.stars} size={34} />
          </span>
        ))}
      </div>
      <div class="tr-flyers" aria-hidden="true">
        {Array.from({ length: FLYERS }, (_, i) => (
          <span
            key={i}
            ref={(el) => {
              flyers.current[i] = el;
            }}
          >
            <AcornIcon />
          </span>
        ))}
      </div>
    </>
  );
}
