/** Little pictures for training: an acorn, a hand, the places, special runs. */
import type { ComponentChildren } from "preact";
import type { SpecialRun } from "../../core/training";
import type { Terrain, ThemeId } from "../../core/types";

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

/** Sky, land and what grows there, for the pictures of a world. */
interface Palette {
  sky: string;
  land: string;
  leaf: string;
  light: string;
  bark: string;
  crack: string;
  path: string;
  band: string;
  /** Pointed trees, tall cacti or round crowns. */
  tree: "round" | "palm" | "pine" | "cactus";
}

const PALETTES: Record<ThemeId, Palette> = {
  meadow: {
    sky: "#8fdcff",
    land: "#7fd04a",
    leaf: "#3fa83f",
    light: "#8fdc4a",
    bark: "#b0703f",
    crack: "#8a5230",
    path: "#ffe3a3",
    band: "#f4c878",
    tree: "round",
  },
  beach: {
    sky: "#7fd8fb",
    land: "#ffe4a3",
    leaf: "#26a862",
    light: "#8fe06a",
    bark: "#d0a066",
    crack: "#a5733f",
    path: "#f2a765",
    band: "#dd8a4c",
    tree: "palm",
  },
  autumn: {
    sky: "#c3e2ee",
    land: "#dfb43c",
    leaf: "#d8481f",
    light: "#ff9a34",
    bark: "#96613f",
    crack: "#6d3f27",
    path: "#ffe2b0",
    band: "#eebf80",
    tree: "round",
  },
  canyon: {
    sky: "#a8dcf0",
    land: "#e8793f",
    leaf: "#2f9a5a",
    light: "#74d070",
    bark: "#cc5a34",
    crack: "#96391f",
    path: "#ffe0a6",
    band: "#f3bf74",
    tree: "cactus",
  },
  snow: {
    sky: "#a9dcfb",
    land: "#f4faff",
    leaf: "#1f7f6a",
    light: "#ffffff",
    bark: "#8fb0dc",
    crack: "#5f7fb8",
    path: "#a9d8f7",
    band: "#84bfea",
    tree: "pine",
  },
  night: {
    sky: "#5a5cc0",
    land: "#3f9ea8",
    leaf: "#2a5fa8",
    light: "#5fd8c4",
    bark: "#7d6bcc",
    crack: "#4f3f9c",
    path: "#eadcff",
    band: "#c9b0f6",
    tree: "round",
  },
};

function Tree(p: { x: number; y: number; s: number; c: Palette }) {
  const { leaf, light, crack, tree } = p.c;
  return (
    <g transform={`translate(${p.x} ${p.y}) scale(${p.s})`}>
      {tree !== "cactus" && <path d="M-2 0h4v-9h-4z" fill={crack} />}
      {tree === "round" && (
        <>
          <circle cy="-15" r="9" fill={leaf} />
          <circle cx="-3" cy="-18" r="4.5" fill={light} />
        </>
      )}
      {tree === "pine" && (
        <>
          <path d="M-9-5h18L0-20z" fill={leaf} />
          <path d="M-7-12h14L0-26z" fill={leaf} />
          <path d="M-4-17h8L0-26z" fill={light} />
        </>
      )}
      {tree === "palm" && (
        <>
          <path d="M-1.6-8-.8-18h2.4l1-0v10z" fill={crack} />
          <path
            d="M0-18q-9-7-13 2 7-5 13-2zM0-18q9-7 13 2-7-5-13-2zM0-18q-8 0-8 9 3-7 8-9zM0-18q8 0 8 9-3-7-8-9zM0-18q-3-9-9-7 6 1 9 7zM0-18q3-9 9-7-6 1-9 7z"
            fill={leaf}
          />
        </>
      )}
      {tree === "cactus" && (
        <path
          d="M0 0v-20M-6-8v-5M6-10v-6M-6-8q0 3 6 3M6-10q0 3-6 3"
          stroke={leaf}
          stroke-width="5"
          stroke-linecap="round"
          fill="none"
        />
      )}
    </g>
  );
}

/** Drawn 100 by 80; the edges are cropped to fit the tile. */
const PLACES: Record<Terrain, (c: Palette) => ComponentChildren> = {
  run: (c) => (
    <>
      <path d="M0 34q25-12 50-4t50-4v54H0z" fill={c.land} />
      <path d="M44 33q3-3 12 0l22 47H16z" fill={c.path} />
      <path d="m40 42 22-1 6 10-34 1zM29 62l44-2 7 13-60 1z" fill={c.band} />
      <Tree x={20} y={46} s={1} c={c} />
      <Tree x={82} y={48} s={1.15} c={c} />
      <Tree x={6} y={62} s={1.3} c={c} />
    </>
  ),
  swim: (c) => (
    <>
      <path d="M0 30q30-10 100 0v50H0z" fill={c.land} />
      <path
        d="M54 26C70 34 34 38 34 50S14 66 12 84h74c0-16 0-20-10-28S72 34 62 26z"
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
      <Tree x={18} y={44} s={1.05} c={c} />
      <Tree x={86} y={45} s={0.95} c={c} />
    </>
  ),
  climb: (c) => (
    <>
      <circle cx="16" cy="58" r="9" fill="#fff" />
      <circle cx="26" cy="61" r="7" fill="#fff" />
      <path d="M30 80q6-40 4-80h32q-2 40 4 80z" fill={c.bark} />
      <path
        d="M42 80V48M42 40V12M53 80V60M53 50V20M61 74V38"
        stroke={c.crack}
        stroke-width="3"
        stroke-linecap="round"
      />
      <path d="M62 36h24" stroke={c.crack} stroke-width="6" />
      <circle cx="88" cy="32" r="11" fill={c.leaf} />
      <path
        d="M0 0h100v7q-9 12-20 5-9 10-20 3-9 9-20 1-9 7-19-2-10 6-21-4z"
        fill={c.light === "#ffffff" ? c.light : c.leaf}
      />
    </>
  ),
  fly: (c) => (
    <>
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
      <path d="M0 68q30-8 100-2v14H0z" fill={c.land} />
      <Tree x={10} y={82} s={1.1} c={c} />
      <Tree x={32} y={85} s={1.3} c={c} />
      <Tree x={56} y={84} s={1.1} c={c} />
      <Tree x={78} y={86} s={1.4} c={c} />
      <Tree x={96} y={82} s={1.1} c={c} />
    </>
  ),
};

/** Where a skill is trained, in the look of a world and of a special run. */
export function PlacePicture({
  terrain,
  world = "meadow",
  special = null,
}: {
  terrain: Terrain;
  world?: ThemeId;
  special?: SpecialRun | null;
}) {
  const c = PALETTES[world];
  return (
    <svg
      class="tr-place"
      viewBox="0 0 100 80"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <title>{terrain}</title>
      <path d="M0 0h100v80H0z" fill={special === "rush" ? "#ffe08a" : c.sky} />
      {PLACES[terrain](c)}
      {special === "night" && (
        <>
          <path d="M0 0h100v80H0z" fill="#141c56" opacity=".62" />
          <path d="M80 8a10 10 0 1 0 9 14A9 9 0 0 1 80 8z" fill="#fff2a8" />
          <g fill="#ffe98a">
            <circle cx="14" cy="12" r="1.6" />
            <circle cx="36" cy="8" r="1.3" />
            <circle cx="58" cy="14" r="1.6" />
          </g>
        </>
      )}
    </svg>
  );
}

export const SPECIAL_NAMES: Record<SpecialRun, string> = {
  rush: "Golden Rush",
  chase: "Chase",
  night: "Night Run",
};

/** An acorn as drawn by AcornIcon, inside another picture. */
function Acorn(p: { x: number; y: number; s: number; gold?: boolean }) {
  return (
    <g transform={`translate(${p.x} ${p.y}) scale(${p.s}) translate(-12 -12)`}>
      <path
        d="M4.5 9c0 7 4 11 7.5 13.5C15.5 20 19.5 16 19.5 9z"
        fill={p.gold ? "#ffcf2e" : "#f08a2c"}
        stroke="#fffbe6"
        stroke-width="1.6"
      />
      <path
        d="M2.8 9.5C2.8 5 7 3.6 12 3.6s9.2 1.4 9.2 5.9c-5 1.6-13.4 1.6-18.4 0z"
        fill={p.gold ? "#e88a00" : "#8a4a22"}
        stroke="#fffbe6"
        stroke-width="1.6"
      />
    </g>
  );
}

/** The round badge of a special run; in a chase the friend looks out of it. */
export function SpecialPicture({
  special,
  children,
}: {
  special: SpecialRun;
  children?: ComponentChildren;
}) {
  return (
    <span class={`tr-badge ${special}`}>
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <title>{SPECIAL_NAMES[special]}</title>
        {special === "rush" && (
          <>
            <g fill="#fff3b0" opacity=".9">
              {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
                <path
                  key={a}
                  d="M32 32 27-6h10z"
                  transform={`rotate(${a + 10} 32 32)`}
                />
              ))}
            </g>
            <Acorn x={16} y={42} s={0.85} gold />
            <Acorn x={49} y={43} s={0.85} gold />
            <Acorn x={32} y={30} s={1.7} gold />
          </>
        )}
        {special === "chase" && (
          <>
            <path
              d="M4 22h14M2 34h12M5 46h15"
              stroke="#fff"
              stroke-width="4"
              stroke-linecap="round"
            />
            <Acorn x={12} y={52} s={0.7} />
          </>
        )}
        {special === "night" && (
          <>
            <path
              d="M39 7a19 19 0 1 0 17 27A17 17 0 0 1 39 7z"
              fill="#fff2a8"
            />
            <g fill="#fff">
              <circle cx="12" cy="13" r="2.4" />
              <circle cx="54" cy="14" r="2" />
              <circle cx="22" cy="54" r="2" />
            </g>
            <circle cx="46" cy="46" r="13" fill="#ffcf5a" opacity=".45" />
            <Acorn x={46} y={46} s={0.85} />
          </>
        )}
      </svg>
      {children}
    </span>
  );
}
