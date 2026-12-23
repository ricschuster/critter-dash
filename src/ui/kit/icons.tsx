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
  | "trophy"
  | "acorn"
  | "bolt"
  | "clock"
  | "up"
  | "sound"
  | "mute"
  | "buzz"
  | "music"
  | "edit"
  | "bin"
  | "wear"
  | "hat"
  | "neck"
  | "face"
  | "back-wear"
  | "crown"
  | "colour"
  | "settings"
  | "dice"
  | "flame"
  | "album"
  | "star"
  | "medal"
  | "heart"
  | "laugh"
  | "rain";

/** Chunky one-colour shapes in the text colour, except the trophies and box. */
const SHAPES: Record<IconName, ComponentChildren> = {
  settings: (
    <>
      <path
        d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l2.8 2.8M16.2 16.2 19 19M19 5l-2.8 2.8M7.8 16.2 5 19"
        class="line"
      />
      <circle cx="12" cy="12" r="5.2" class="line" />
    </>
  ),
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
  bolt: <path d="M14 1.5 3.5 14H11l-1.5 8.5L20.5 10H13z" />,
  buzz: (
    <>
      <rect x="7" y="2.5" width="10" height="19" rx="2.6" />
      <path d="M3.4 8v8M20.6 8v8" class="line thin" />
    </>
  ),
  clock: (
    <path
      fill-rule="evenodd"
      d="M12 1.5a10.5 10.5 0 1 0 0 21 10.5 10.5 0 0 0 0-21zM10.6 6h2.8v5.3l4 2.4-1.5 2.4-5.3-3.2z"
    />
  ),
  up: <path d="M12 2 2.5 12H8v9.5h8V12h5.5z" />,
  sound: (
    <>
      <path d="M2.5 8.5v7H7l6 5v-17l-6 5z" />
      <path
        d="M16.5 8.5c2 2 2 5 0 7M19.3 5.5c3.6 3.6 3.6 9.4 0 13"
        class="line thin"
      />
    </>
  ),
  mute: (
    <>
      <path d="M2.5 8.5v7H7l6 5v-17l-6 5z" />
      <path d="m16.5 9 6 6m0-6-6 6" class="line thin" />
    </>
  ),
  music: (
    <>
      <path d="M8 4.5 20 2v4.5L10.5 8.5V18H8z" />
      <path d="M17.5 4h2.5v12h-2.5z" />
      <ellipse cx="6.7" cy="18" rx="3.8" ry="3.2" />
      <ellipse cx="16.2" cy="16" rx="3.8" ry="3.2" />
    </>
  ),
  edit: (
    <path d="M15.5 3.2a2 2 0 0 1 2.8 0l2.5 2.5a2 2 0 0 1 0 2.8L19 10.3 13.7 5zM12.3 6.4l5.3 5.3-9.4 9.4L2 22l.9-6.2z" />
  ),
  bin: (
    <>
      <path d="M8.5 2h7l1 2.2h5v3.3h-19V4.2h5z" />
      <path d="M4 9h16l-1.2 11.2A2 2 0 0 1 16.8 22H7.2a2 2 0 0 1-2-1.8z" />
    </>
  ),
  crown: (
    <path d="M2.5 6.5 7.3 10 12 3l4.7 7 4.8-3.5L19.6 17H4.4zM4.6 18.8h14.8v2.7H4.6z" />
  ),
  wear: (
    <path d="M8.300 2.500 1.500 6l2 6 3-1.200V21.500h11V10.800l3 1.200 2-6-6.800-3.500a3.900 3.900 0 0 1-7.400 0z" />
  ),
  neck: (
    <>
      <path d="M2.200 5.600C1.500 4.800 2.500 4 3.500 4.500L10 8.300v7.400l-6.500 3.800c-1 .5-2-.3-1.300-1.100C3.800 15 3.800 9 2.200 5.600zM21.800 5.600c.7-.8-.3-1.600-1.300-1.100L14 8.300v7.400l6.500 3.800c1 .5 2-.3 1.300-1.100-1.600-3.400-1.600-9.400 0-12.800z" />
      <rect x="9" y="8" width="6" height="8" rx="2.200" />
    </>
  ),
  face: (
    <path d="M1.500 7.500h21v3.200h-1c0 4.800-2 7-4.700 7-2.700 0-4.300-2.300-4.300-5.700h-1c0 3.400-1.600 5.700-4.300 5.700s-4.700-2.200-4.700-7h-1z" />
  ),
  "back-wear": (
    <>
      <path d="M8.500 6V4.500a3.500 3.500 0 0 1 7 0V6" class="line thin" />
      <path
        fill-rule="evenodd"
        d="M9.500 5h5A5.500 5.500 0 0 1 20 10.500V19a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-8.500A5.500 5.500 0 0 1 9.500 5zM8.500 9.200v2h7v-2zM7.300 14.300v4.700h9.400v-4.700z"
      />
      <path d="M1 13h2v7.500a2 2 0 0 1-2-2zM21 13h2v5.500a2 2 0 0 1-2 2z" />
    </>
  ),
  hat: (
    <>
      <path d="M6 15.5C6 4 9 3 12 3s6 1 6 12.5z" />
      <rect x="1" y="15" width="22" height="5.5" rx="2.7" />
    </>
  ),
  colour: (
    <path d="M12 1.5C8 7 4.5 10.5 4.5 15a7.5 7.5 0 0 0 15 0c0-4.5-3.5-8-7.5-13.5z" />
  ),
  dice: (
    <path
      fill-rule="evenodd"
      d="M6 2h12a4 4 0 0 1 4 4v12a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V6a4 4 0 0 1 4-4zM7.5 5.4a2.1 2.1 0 1 0 0 4.2 2.1 2.1 0 0 0 0-4.2zM16.5 5.4a2.1 2.1 0 1 0 0 4.2 2.1 2.1 0 0 0 0-4.2zM12 9.9a2.1 2.1 0 1 0 0 4.2 2.1 2.1 0 0 0 0-4.2zM7.5 14.4a2.1 2.1 0 1 0 0 4.2 2.1 2.1 0 0 0 0-4.2zM16.5 14.4a2.1 2.1 0 1 0 0 4.2 2.1 2.1 0 0 0 0-4.2z"
    />
  ),
  flame: (
    <>
      <path
        d="M12.5 1c.6 4.3 7.5 7 7.5 13.5a8 8 0 0 1-16 0c0-3.2 1.6-5.6 3.4-7.2.2 1.7.8 2.9 2 3.7C8.8 7 10.1 3.5 12.5 1z"
        fill="var(--flame, #ff7a3c)"
      />
      <path
        d="M12.3 11.5c.4 2.3 3.2 3.3 3.2 6.3a3.5 3.5 0 0 1-7 0c0-2.6 2.3-3.8 3.8-6.3z"
        fill="var(--flame-heart, #ffd84a)"
      />
    </>
  ),
  album: (
    <>
      <path
        fill-rule="evenodd"
        d="M6 1.5h12.5A2.5 2.5 0 0 1 21 4v16a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 20V4A2.5 2.5 0 0 1 6 1.5zM6 4.2v15.6h1.4V4.2z"
      />
      <path
        d="m14.1 6.6 1.5 3.2 3.4.5-2.5 2.4.6 3.5-3-1.7-3 1.7.6-3.5-2.5-2.4 3.4-.5z"
        fill="#ffc933"
      />
    </>
  ),
  star: (
    <path
      d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5-5.9-3.2-5.9 3.2 1.2-6.5L2.5 9.4l6.6-.9z"
      stroke="currentColor"
      stroke-width="1.6"
      stroke-linejoin="round"
    />
  ),
  medal: (
    <>
      <path d="M5.5 1h5l3 7.5h-5zM18.5 1h-5l-3 7.5h5z" opacity=".75" />
      <path
        fill-rule="evenodd"
        d="M12 7a8 8 0 1 0 0 16 8 8 0 0 0 0-16zm0 3.4 1.4 2.9 3.2.4-2.3 2.2.6 3.2-2.9-1.6-2.9 1.6.6-3.2-2.3-2.2 3.2-.4z"
      />
    </>
  ),
  heart: (
    <path d="M12 21.5C5 16 1.8 12.6 1.8 8.300a5.4 5.4 0 0 1 10.2-2.5 5.4 5.4 0 0 1 10.2 2.500c0 4.3-3.2 7.7-10.2 13.200z" />
  ),
  laugh: (
    <path
      fill-rule="evenodd"
      d="M12 1.500a10.5 10.5 0 1 0 0 21 10.5 10.5 0 0 0 0-21zM5.6 12.500h12.800a6.4 6.6 0 0 1-12.8 0zM8.3 6.300a1.9 2 0 1 0 0 4 1.9 2 0 0 0 0-4zM15.7 6.300a1.9 2 0 1 0 0 4 1.9 2 0 0 0 0-4z"
    />
  ),
  rain: (
    <>
      <path d="M7 14.500a5 5 0 0 1-.6-9.9 6.3 6.3 0 0 1 11.8 1.3 4.4 4.4 0 0 1-.4 8.600z" />
      <path d="m8 17-1.3 4M12.7 17l-1.3 4M17.4 17l-1.3 4" class="line thin" />
    </>
  ),
  acorn: (
    <>
      <path
        d="M4.8 9.5h14.4c.3 6.5-4 9.5-7.2 13-3.2-3.5-7.5-6.5-7.2-13z"
        fill="#ffc933"
      />
      <path
        d="M7.3 11.5h2.4c0 3 .6 5 1.5 7-2.4-2-3.9-4-3.9-7z"
        fill="#fff"
        opacity=".6"
      />
      <path
        d="M12 6c0-2 .5-3.2 2-4.3"
        class="line thin"
        style={{ stroke: "#b9722c" }}
      />
      <path
        d="M3 10.5C3 6.5 7 4.5 12 4.5s9 2 9 6c0 .8-.6 1.2-1.4 1.2H4.4c-.8 0-1.4-.4-1.4-1.2z"
        fill="#d98a14"
      />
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
