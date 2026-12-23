import { describe, expect, it } from "vitest";
import { type Box, clashes, freePlace } from "../../src/app/toastPlace";

const room: Box = { left: 8, top: 8, right: 352, bottom: 632 };
const size = { w: 240, h: 53 };

describe("a place for the sticker message", () => {
  it("is at the top in the middle of an empty screen", () => {
    expect(freePlace(size, room, [])).toMatchObject({ left: 60, top: 8 });
  });
  it("covers nothing that is there", () => {
    const taken: Box[] = [
      { left: 0, top: 0, right: 360, bottom: 60 },
      { left: 0, top: 70, right: 80, bottom: 140 },
      { left: 100, top: 180, right: 300, bottom: 600 },
    ];
    const at = freePlace(size, room, taken);
    expect(at).not.toBeNull();
    for (const t of taken) expect(clashes(at as Box, t)).toBe(false);
  });
  it("waits on a full screen, and where it does not fit", () => {
    const all = { left: 0, top: 0, right: 360, bottom: 640 };
    expect(freePlace(size, room, [all])).toBeNull();
    expect(freePlace({ w: 400, h: 50 }, room, [])).toBeNull();
  });
});
