/** What differs when the game runs inside the Android app (ADR 0005). */

/** The app puts `Capacitor` on the page before any script of ours runs. */
export function inApp(): boolean {
  const { Capacitor } = globalThis as {
    Capacitor?: { isNativePlatform?: () => boolean };
  };
  return Capacitor?.isNativePlatform?.() === true;
}

/**
 * Writes the text to a file in the cache and opens the share sheet with it.
 * False when that failed; closing the sheet is no failure.
 */
export async function shareFile(name: string, text: string): Promise<boolean> {
  try {
    // Loaded here only, so that the web build's start does not grow.
    const [{ Filesystem, Directory, Encoding }, { Share }] = await Promise.all([
      import("@capacitor/filesystem"),
      import("@capacitor/share"),
    ]);
    const { uri } = await Filesystem.writeFile({
      path: name,
      data: text,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });
    await Share.share({ title: name, files: [uri] });
    return true;
  } catch (error) {
    return error instanceof Error && /share cancell?ed/i.test(error.message);
  }
}

/** The app shrinks above the keyboard; the field typed in has to stay in sight. */
export function keepFieldVisible(): void {
  window.addEventListener("resize", () => {
    const field = document.activeElement;
    if (field instanceof HTMLInputElement)
      field.scrollIntoView({ block: "nearest" });
  });
}
