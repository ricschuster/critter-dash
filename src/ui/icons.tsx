import type { SectionKind, Terrain, Worn } from "../core/types";
import { CritterFace } from "./kit/portraits";

export function KindIcon({
  kind,
  size = 18,
}: {
  kind: SectionKind;
  size?: number;
}) {
  const common = {
    viewBox: "0 0 24 24",
    width: size,
    height: size,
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
          <path
            d="M1.5 20.5 8.5 7l3 5 3.5-8.5 7.5 17z"
            fill="#fff"
            stroke="none"
          />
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

/** A critter's portrait, filling its box. */
export function Face(p: {
  speciesId: string;
  colour: string;
  hat?: string | undefined;
  wear?: Worn | undefined;
}) {
  return <CritterFace {...p} />;
}

/** A cheer. */
export function Heart({ size = 18 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <title>Cheer</title>
      <path
        d="M12 21C5 15.4 2 12 2 8a5.3 5.3 0 0 1 10-2.6A5.3 5.3 0 0 1 22 8c0 4-3 7.4-10 13z"
        fill="currentColor"
      />
    </svg>
  );
}

/** The finish flag: of the Final Dash, and of the stretch where it goes off. */
export function FinishFlag({ size = 24 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <title>Final Dash</title>
      <path d="M4 2v20" stroke="#3b2f4a" stroke-width="3.500" />
      <path d="M5 3h17v12H5z" fill="#fff" stroke="#3b2f4a" stroke-width="2" />
      <path
        d="M6 4h4v3.500H6zM14 4h4v3.500h-4zM10 7.500h4V11h-4zM18 7.500h3V11h-3zM6 11h4v3H6zM14 11h4v3h-4z"
        fill="#3b2f4a"
      />
    </svg>
  );
}

/** Terrain icon: fly uses the glide icon. */
export function TerrainIcon({
  terrain,
  size = 18,
}: {
  terrain: Terrain;
  size?: number;
}) {
  return <KindIcon kind={terrain === "fly" ? "glide" : terrain} size={size} />;
}

/** The golden star of a spot where a dash is perfect. */
export function SpotStar({ size = 18 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <title>Perfect spot</title>
      <path
        d="m12 2 3 6.600 7.200.8-5.300 4.900 1.400 7.100L12 17.900l-6.300 3.500 1.400-7.100L1.800 9.400l7.200-.8z"
        fill="#ffd23f"
        stroke="#3b2f4a"
        stroke-width="2"
        stroke-linejoin="round"
      />
    </svg>
  );
}
