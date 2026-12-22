import type { ComponentChildren } from "preact";

export type IconName =
  | "back"
  | "left"
  | "right"
  | "close"
  | "plus"
  | "tick"
  | "lock"
  | "flag"
  | "train"
  | "gadgets"
  | "shop"
  | "box"
  | "home"
  | "retry"
  | "players"
  | "trophy";

/** Chunky one-colour shapes in the text colour, except the trophy and box. */
const SHAPES: Record<IconName, ComponentChildren> = {
  back: <path d="M15 4 7 12l8 8" class="line" />,
  left: <path d="M15 4 7 12l8 8" class="line" />,
  right: <path d="m9 4 8 8-8 8" class="line" />,
  close: <path d="m5.5 5.5 13 13m0-13-13 13" class="line" />,
  plus: <path d="M12 4v16M4 12h16" class="line" />,
  tick: <path d="m4.5 12.5 5 5 10-11" class="line" />,
  lock: (
    <>
      <path d="M8 11V8a4 4 0 0 1 8 0v3" class="line thin" />
      <rect x="4.5" y="10.5" width="15" height="11" rx="3" />
    </>
  ),
  flag: (
    <>
      <path d="M5 3v19" class="line thin" />
      <path d="M6 3.5c5-2 8 2 14 0v10c-6 2-9-2-14 0z" />
    </>
  ),
  train: (
    <>
      <path d="M8 12h8" class="line" />
      <rect x="4.6" y="5" width="4.4" height="14" rx="2" />
      <rect x="15" y="5" width="4.4" height="14" rx="2" />
      <rect x="1" y="8.5" width="3" height="7" rx="1.5" />
      <rect x="20" y="8.5" width="3" height="7" rx="1.5" />
    </>
  ),
  gadgets: (
    <>
      <path d="M12 1.5 14 5h-4zM12 22.5 10 19h4zM1.5 12 5 10v4zM22.5 12 19 14v-4zM4.6 4.6l3.8 1.1-2.7 2.7zM19.4 19.4l-3.8-1.1 2.7-2.7zM19.4 4.6l-1.1 3.8-2.7-2.7zM4.6 19.4l1.1-3.8 2.7 2.7z" />
      <path
        fill-rule="evenodd"
        d="M12 4.5a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15zM12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6z"
      />
    </>
  ),
  shop: (
    <>
      <path d="M8 9V7a4 4 0 0 1 8 0v2" class="line thin" />
      <path d="M4.5 8.5h15l1.3 11a2.3 2.3 0 0 1-2.3 2.5h-13a2.3 2.3 0 0 1-2.3-2.5z" />
    </>
  ),
  box: (
    <>
      <path
        d="M12 7C8 7 6 5.5 6.5 3.7S10.5 2.5 12 7c1.5-4.5 5-5.1 5.5-3.3S16 7 12 7z"
        class="line thin"
      />
      <rect x="2.5" y="7" width="19" height="5" rx="1.5" />
      <path d="M4 13.5h6.8V22H6a2 2 0 0 1-2-2zM13.2 13.5H20V20a2 2 0 0 1-2 2h-4.8z" />
    </>
  ),
  home: (
    <path d="M12 2.5 1.8 11.5H5V20a1.5 1.5 0 0 0 1.5 1.5H10V15h4v6.5h3.5A1.5 1.5 0 0 0 19 20v-8.5h3.2z" />
  ),
  retry: (
    <>
      <path d="M18.5 8A8 8 0 1 0 20 13" class="line" />
      <path d="M21.5 2.5v8h-8z" />
    </>
  ),
  players: (
    <>
      <circle cx="8.5" cy="8" r="4.5" />
      <path d="M.5 21c0-9 16-9 16 0z" />
      <circle cx="17.5" cy="9" r="3.5" />
      <path d="M18.5 21h5c0-5-3-7-6.5-6.8 1.5 1.8 1.7 4 1.5 6.8z" />
    </>
  ),
  trophy: (
    <>
      <path
        d="M6 5H2.5c0 5 2 7 5 7M18 5h3.5c0 5-2 7-5 7"
        class="line thin"
        style={{ stroke: "#e39a10" }}
      />
      <path d="M10.5 14h3v5h-3z" fill="#e39a10" />
      <path d="M5.5 2.5h13V8a6.5 7.5 0 0 1-13 0z" fill="#ffc933" />
      <path d="M8 4.5h2.2V11C8.5 9.8 8 8 8 6.5z" fill="#fff" opacity=".6" />
      <rect x="6.5" y="18.5" width="11" height="3.5" rx="1.5" fill="#b9722c" />
    </>
  ),
};

export function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  return (
    <svg
      class="cd-icon"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden="true"
    >
      <title>{name}</title>
      {SHAPES[name]}
    </svg>
  );
}

export function Coin({ size = 24 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <title>Coins</title>
      <circle cx="12" cy="12.8" r="10.5" fill="#d98a08" />
      <circle cx="12" cy="11.5" r="10.5" fill="#ffc933" />
      <circle cx="12" cy="11.5" r="7.6" fill="#ffe07a" />
      <path
        d="M12 6.5c-2.5 0-4 1.5-4 3.5h8c0-2-1.5-3.5-4-3.5zM8.5 11c0 3 2 4.5 3.5 6 1.5-1.5 3.5-3 3.5-6z"
        fill="#d98a08"
      />
    </svg>
  );
}

export function Star({ on, size = 40 }: { on: boolean; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <title>{on ? "Star" : "No star"}</title>
      <path
        d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5-5.9-3.2-5.9 3.2 1.2-6.5L2.5 9.4l6.6-.9z"
        fill={on ? "#ffc933" : "#e5dccb"}
        stroke={on ? "#e39a10" : "#cfc3ad"}
        stroke-width="2"
        stroke-linejoin="round"
      />
    </svg>
  );
}
