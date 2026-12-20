import type { ComponentChildren } from "preact";
import type { SectionKind, Terrain } from "../core/types";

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
export function Face({
  speciesId,
  colour,
}: {
  speciesId: string;
  colour: string;
}) {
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
