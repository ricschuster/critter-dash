/** Little pictures for training: an acorn, a hand and the four places. */
import type { ComponentChildren } from "preact";
import type { Terrain } from "../../core/types";

export function AcornIcon({ gold = false }: { gold?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <title>Acorn</title>
      <path
        d="M4.5 9c0 7 4 11 7.5 13.5C15.5 20 19.5 16 19.5 9z"
        fill={gold ? "#ffcf2e" : "#f08a2c"}
        stroke="#fffbe6"
        stroke-width="1.6"
      />
      <path
        d="M2.8 9.5C2.8 5 7 3.6 12 3.6s9.2 1.4 9.2 5.9c-5 1.6-13.4 1.6-18.4 0z"
        fill={gold ? "#e88a00" : "#8a4a22"}
        stroke="#fffbe6"
        stroke-width="1.6"
      />
      <path d="M12 3.6V1.4" stroke="#8a4a22" stroke-width="2.4" />
    </svg>
  );
}

export function HandIcon() {
  return (
    <svg viewBox="0 0 48 56" aria-hidden="true">
      <title>Hand</title>
      <path
        d="M18 5a5 5 0 0 1 10 0v18l11 3c4 1 6 4 5 8l-3 13c-1 4-4 6-8 6H22c-3 0-5-1-7-4L5 35c-2-3 1-8 5-6l8 5z"
        fill="#fff"
        stroke="#3b2f4a"
        stroke-width="3"
        stroke-linejoin="round"
      />
    </svg>
  );
}

const TREE = (x: number, y: number, s: number) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-2 0h4v-9h-4z" fill="#8a5230" />
    <circle cx="0" cy="-15" r="9" fill="#3fa83f" />
    <circle cx="-3" cy="-18" r="4.5" fill="#8fdc4a" />
  </g>
);

/** Drawn 100 by 80; the edges are cropped to fit the tile. */
const PLACES: Record<Terrain, ComponentChildren> = {
  run: (
    <>
      <path d="M0 0h100v80H0z" fill="#8fdcff" />
      <path d="M0 34q25-12 50-4t50-4v54H0z" fill="#7fd04a" />
      <path d="M44 33q3-3 12 0l22 47H16z" fill="#ffe3a3" />
      <path d="m40 42 22-1 6 10-34 1zM29 62l44-2 7 13-60 1z" fill="#f4c878" />
      {TREE(20, 46, 1)}
      {TREE(82, 48, 1.15)}
      {TREE(6, 62, 1.3)}
    </>
  ),
  swim: (
    <>
      <path d="M0 0h100v80H0z" fill="#a5e6ff" />
      <path d="M0 30q30-10 100 0v50H0z" fill="#7fd04a" />
      <path
        d="M46 29q24 8 4 17T30 80h62q0-18-18-28T58 29z"
        fill="#2fc7dc"
        stroke="#f2feff"
        stroke-width="3"
      />
      <path
        d="M52 60q6-5 12 0t12 0M44 71q6-5 12 0t12 0"
        stroke="#d6fbff"
        stroke-width="3"
        fill="none"
        stroke-linecap="round"
      />
      {TREE(18, 44, 1.05)}
      {TREE(86, 45, 0.95)}
    </>
  ),
  climb: (
    <>
      <path d="M0 0h100v80H0z" fill="#6cc4fb" />
      <circle cx="16" cy="58" r="9" fill="#fff" />
      <circle cx="26" cy="61" r="7" fill="#fff" />
      <path d="M30 80q6-40 4-80h32q-2 40 4 80z" fill="#b0703f" />
      <path
        d="M42 80V48M42 40V12M53 80V60M53 50V20M61 74V38"
        stroke="#8a5230"
        stroke-width="3"
        stroke-linecap="round"
      />
      <path d="M62 36h24" stroke="#8a5230" stroke-width="6" />
      <circle cx="88" cy="32" r="11" fill="#5cb63c" />
      <path
        d="M0 0h100v7q-9 12-20 5-9 10-20 3-9 9-20 1-9 7-19-2-10 6-21-4z"
        fill="#5cb63c"
      />
    </>
  ),
  fly: (
    <>
      <path d="M0 0h100v80H0z" fill="#79cdfc" />
      <g fill="#fff">
        <circle cx="22" cy="26" r="9" />
        <circle cx="33" cy="24" r="11" />
        <circle cx="44" cy="28" r="8" />
        <circle cx="76" cy="14" r="7" />
        <circle cx="85" cy="16" r="6" />
      </g>
      <path
        d="M56 36q18-2 34 8M50 46q16-1 28 6"
        stroke="#fff"
        stroke-width="3"
        fill="none"
        stroke-linecap="round"
        opacity=".85"
      />
      <path
        d="M0 66q6-12 14-4 6-12 15-3 8-10 16 0 8-11 17 0 8-9 16 1 9-9 22 2v20H0z"
        fill="#3fa83f"
      />
    </>
  ),
};

export function PlacePicture({ terrain }: { terrain: Terrain }) {
  return (
    <svg
      class="tr-place"
      viewBox="0 0 100 80"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <title>{terrain}</title>
      {PLACES[terrain]}
    </svg>
  );
}
