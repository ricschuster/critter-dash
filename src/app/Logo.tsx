/** The game's name, drawn. The load screen in index.html has the same one. */
export function Logo() {
  const word = (text: string, x: number, y: number, size: number, dy: string) =>
    ["ink low", "ink", "rim", "face"].map((layer) => (
      <text
        key={layer}
        class={`${layer} ${text.toLowerCase()}`}
        x={x}
        y={y + (layer === "ink low" ? 9 : 0)}
        font-size={size}
        dy={dy}
      >
        {text}
      </text>
    ));
  return (
    <h1 class="cd-logo" aria-label="Critter Dash">
      <svg viewBox="0 0 400 214" aria-hidden="true">
        <title>Critter Dash</title>
        <defs>
          <linearGradient id="logo-a" x1="0" y1="0" x2="0" y2="1">
            <stop offset=".35" stop-color="#fff" />
            <stop offset=".9" stop-color="#a9e2ff" />
          </linearGradient>
          <linearGradient id="logo-b" x1="0" y1="0" x2="0" y2="1">
            <stop offset=".3" stop-color="#ffe95e" />
            <stop offset=".9" stop-color="#ff9d1c" />
          </linearGradient>
        </defs>
        <g transform="rotate(-4 200 107)">
          <g class="speed">
            <path d="M34 134h62M14 158h74M42 182h50" class="ink" />
            <path d="M34 134h62M14 158h74M42 182h50" class="line" />
          </g>
          {word("Critter", 200, 92, 104, "3 -6 3 -5 4 -5 5")}
          {word("Dash", 234, 188, 118, "0 -5 5 -5")}
        </g>
      </svg>
    </h1>
  );
}
