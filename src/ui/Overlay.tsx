import { useEffect, useState } from "preact/hooks";

export function Overlay({
  showFps,
  subscribeFps,
}: {
  showFps: boolean;
  subscribeFps: (cb: (fps: number) => void) => void;
}) {
  const [fps, setFps] = useState(0);
  useEffect(() => {
    if (showFps) subscribeFps(setFps);
  }, [showFps, subscribeFps]);
  return (
    <>
      <div class="title">Critter Dash</div>
      {showFps && <div class="fps">{fps} fps</div>}
    </>
  );
}
