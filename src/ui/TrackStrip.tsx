/** A track from the side: hills, pools, cliffs and drops, with skill icons. */
import { sectionType } from "../core/sections";
import type { Track } from "../core/types";
import { type StripPart, trackStrip } from "../view/trackStrip";
import { KindIcon } from "./icons";

const W = 360;
const H = 132;
const PAD = { x: 27, top: 40, bottom: 24 };
const BADGE = 24;

const POOL = 13;

/** The ground line of a part, from its start to its end. */
function ground(p: StripPart): string {
  if (p.kind === "swim")
    return `V${p.y0 + POOL - 3}Q${p.x0} ${p.y0 + POOL} ${p.x0 + 4} ${p.y0 + POOL}H${p.x1 - 4}Q${p.x1} ${p.y0 + POOL} ${p.x1} ${p.y0 + POOL - 3}V${p.y1}`;
  if (p.kind === "climb") {
    const foot = p.x0 + (p.x1 - p.x0) * 0.3;
    return `H${foot}L${foot + 3} ${p.y1}H${p.x1}`;
  }
  return `V${p.y1}H${p.x1}`;
}

/** Where a part's icon sits: over the ground, or beside the cliff. */
function iconSpot(p: StripPart): [number, number] {
  const mid = (p.x0 + p.x1) / 2;
  if (p.kind === "climb") return [mid + 2, p.y1 - 19];
  if (p.kind === "glide") return [mid + 5, (p.y0 + p.y1) / 2 - 17];
  return [mid, p.y0 - 19];
}

export function TrackStrip({ track }: { track: Track }) {
  const { parts } = trackStrip(track, W, H, PAD);
  const first = parts[0] as StripPart;
  const last = parts[parts.length - 1] as StripPart;
  const line = `M0 ${first.y0}H${first.x0}${parts.map(ground).join("")}H${W}`;
  return (
    <svg class="cd-strip" viewBox={`0 0 ${W} ${H}`} role="img">
      <title>{track.name}</title>
      {/* Deeper than the picture, for a card that is higher than it. */}
      <path d={`${line}V${H * 5}H0z`} class="earth" />
      <path d={line} class="turf" />
      {parts.map((p) => {
        const key = p.x0;
        if (p.kind === "swim")
          return (
            <g key={key}>
              <path
                d={`M${p.x0 + 1} ${p.y0 + 2}H${p.x1 - 1}V${p.y0 + POOL - 4}Q${p.x1 - 1} ${p.y0 + POOL - 1} ${p.x1 - 5} ${p.y0 + POOL - 1}H${p.x0 + 5}Q${p.x0 + 1} ${p.y0 + POOL - 1} ${p.x0 + 1} ${p.y0 + POOL - 4}z`}
                class="water"
              />
              <path d={`M${p.x0 + 2} ${p.y0 + 2.5}H${p.x1 - 2}`} class="foam" />
            </g>
          );
        if (p.kind === "climb") {
          const foot = p.x0 + (p.x1 - p.x0) * 0.3;
          return (
            <path
              key={key}
              d={`M${foot} ${p.y0}L${foot + 3} ${p.y1}`}
              class="cliff"
            />
          );
        }
        if (p.kind === "glide")
          return (
            <path
              key={key}
              d={`M${p.x0} ${p.y0 - 4}Q${p.x0 + (p.x1 - p.x0) * 0.55} ${p.y0 - 2} ${p.x1 - 3} ${p.y1 - 5}`}
              class="glide"
            />
          );
        return null;
      })}
      <path d={`M9 ${first.y0}v-26`} class="pole" />
      <path d={`M9 ${first.y0 - 26}l15 5-15 6z`} class="start" />
      <g transform={`translate(${W - 5} ${last.y1 - 28})`}>
        <path d="M0 0v28" class="pole" />
        <rect x="-18" width="18" height="12" fill="#fff" stroke="#3b2f4a" />
        <path d="M-18 0h6v6h-6zM-6 0h6v6h-6zM-12 6h6v6h-6z" fill="#3b2f4a" />
      </g>
      {parts.map((p) => {
        const [x, y] = iconSpot(p);
        return (
          <g
            key={p.x0}
            class={`t-${sectionType(p.kind).terrain}`}
            transform={`translate(${x - BADGE / 2} ${y - BADGE / 2})`}
          >
            <circle cx={BADGE / 2} cy={BADGE / 2} r={BADGE / 2} class="badge" />
            <g transform="translate(4 4)">
              <KindIcon kind={p.kind} size={16} />
            </g>
          </g>
        );
      })}
    </svg>
  );
}
