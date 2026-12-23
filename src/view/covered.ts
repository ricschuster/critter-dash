/** A scene that fills the screen lets the one behind it rest. */
let covers = 0;

/** Call when a scene covers the others; the answer takes the cover away. */
export function coverScenes(): () => void {
  let on = true;
  covers++;
  return () => {
    if (on) covers--;
    on = false;
  };
}

export const isCovered = (): boolean => covers > 0;
