import { afterEach, expect, test, vi } from "vitest";
import { inApp, shareFile } from "../../src/app/native";

const share = vi.fn(async () => {});
const writeFile = vi.fn(async () => ({ uri: "file:///cache/save.json" }));
vi.mock("@capacitor/share", () => ({ Share: { share } }));
vi.mock("@capacitor/filesystem", () => ({
  Filesystem: { writeFile },
  Directory: { Cache: "CACHE" },
  Encoding: { UTF8: "utf8" },
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

test("only the app counts as the app", () => {
  expect(inApp()).toBe(false);
  vi.stubGlobal("Capacitor", { isNativePlatform: () => true });
  expect(inApp()).toBe(true);
});

test("the save is written to the cache and shared", async () => {
  expect(await shareFile("save.json", "{}")).toBe(true);
  expect(writeFile).toHaveBeenCalledWith({
    path: "save.json",
    data: "{}",
    directory: "CACHE",
    encoding: "utf8",
  });
  expect(share).toHaveBeenCalledWith({
    title: "save.json",
    files: ["file:///cache/save.json"],
  });
});

test("a closed share sheet is no failure, anything else is", async () => {
  share.mockRejectedValueOnce(new Error("Share canceled"));
  expect(await shareFile("save.json", "{}")).toBe(true);
  writeFile.mockRejectedValueOnce(new Error("disk full"));
  expect(await shareFile("save.json", "{}")).toBe(false);
});
