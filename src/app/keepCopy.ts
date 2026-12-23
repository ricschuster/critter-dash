/** Hands a copy of the save to whoever plays: a download, or the share sheet. */
import { SAVE_VERSION } from "../core/save";
import { exportSave } from "../core/saveCopy";
import { inApp, shareFile } from "./native";
import type { GameStore } from "./store";

export const copyOf = (store: GameStore): string =>
  exportSave({ version: SAVE_VERSION, profiles: [...store.profiles] });

function saveName(): string {
  return `critter-dash-save-${new Date().toISOString().slice(0, 10)}.json`;
}

function download(text: string): void {
  const url = URL.createObjectURL(
    new Blob([text], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = saveName();
  link.click();
  // Not at once: some browsers start the download a moment later.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** False when it could not be handed over. */
export async function keepCopy(text: string): Promise<boolean> {
  // The app's web view cannot download.
  if (inApp()) return shareFile(saveName(), text);
  download(text);
  return true;
}
