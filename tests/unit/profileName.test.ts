import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanName, MAX_NAME } from "../../src/core/profile";

const FAMILY = "\u{1F468}\u200d\u{1F469}\u200d\u{1F467}";
const FLAG = "\u{1F1F3}\u{1F1F1}";
const FOX = "\u{1F98A}";

describe("cleanName", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("trims and keeps at most the longest length", () => {
    expect(cleanName("  Robin  ")).toBe("Robin");
    expect(cleanName("a".repeat(30))).toBe("a".repeat(MAX_NAME));
  });

  it("never cuts an emoji, a flag or a joined emoji in half", () => {
    const a = "a".repeat(MAX_NAME - 1);
    expect(cleanName(`${a}${FOX}`)).toBe(a);
    expect(cleanName(FLAG.repeat(5))).toBe(FLAG.repeat(4));
    expect(cleanName(`abcdefghij${FAMILY}`)).toBe("abcdefghij");
    expect(cleanName(`abcdefgh${FAMILY}`)).toBe(`abcdefgh${FAMILY}`);
  });

  it("trims again after cutting", () => {
    expect(cleanName(`${"a".repeat(14)} ${FOX}`)).toBe("a".repeat(14));
  });

  it("cuts by code points without a segmenter", () => {
    vi.stubGlobal("Intl", {});
    const a = "a".repeat(MAX_NAME - 1);
    expect(cleanName(`${a}${FOX}`)).toBe(a);
  });

  it("is never blank", () => {
    for (const name of ["", "   ", undefined, 3, `a${"\u0301".repeat(20)}`])
      expect(cleanName(name)).toBe("Player");
  });
});
