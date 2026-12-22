import { afterEach, expect, test, vi } from "vitest";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

test("sound stops in the background and comes back", async () => {
  let follow = () => {};
  const page = {
    hidden: false,
    addEventListener: (_: string, listener: () => void) => {
      follow = listener;
    },
  };
  const suspend = vi.fn(async () => {});
  const resume = vi.fn(async () => {});
  vi.stubGlobal("document", page);
  vi.stubGlobal("window", {
    AudioContext: class {
      state = "running";
      suspend = suspend;
      resume = resume;
    },
  });
  const { unlock } = await import("../../src/view/sound");
  unlock();
  page.hidden = true;
  follow();
  expect(suspend).toHaveBeenCalledTimes(1);
  expect(resume).not.toHaveBeenCalled();
  page.hidden = false;
  follow();
  expect(resume).toHaveBeenCalledTimes(1);
});
