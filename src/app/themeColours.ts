/** The world themes as CSS variables, for screens drawn in HTML. */
import type { ThemeId } from "../core/types";
import { THEMES } from "../view/themes";

const css = (n: number) => `#${n.toString(16).padStart(6, "0")}`;

export function themeVars(id: ThemeId): Record<string, string> {
  const t = THEMES[id];
  return {
    "--sky-top": css(t.sky.top),
    "--sky-mid": css(t.sky.mid),
    "--sky-low": css(t.sky.horizon),
    "--ground-a": css(t.ground.a),
    "--ground-b": css(t.ground.b),
    "--rim": css(t.ground.rim),
    "--earth-a": css(t.ground.layers[0]),
    "--earth-b": css(t.ground.layers[2]),
    "--path": css(t.track.a),
    "--path-edge": css(t.track.b),
    "--water": css(t.water.shallow),
    "--water-deep": css(t.water.deep),
    "--wall": css(t.wall.a),
    "--wall-edge": css(t.wall.post),
  };
}
