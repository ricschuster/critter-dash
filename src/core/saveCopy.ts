/** A copy of the save as a file: written out, and read back through repair. */
import { loadSave, SAVE_VERSION, type SaveData } from "./save";

/** Far more than six players can fill. */
const MAX_LENGTH = 2_000_000;

export function exportSave(save: SaveData): string {
  return JSON.stringify(save, null, 1);
}

/** The players in a copy, repaired; null when it is no save with players. */
export function importSave(text: string): SaveData | null {
  if (text.length > MAX_LENGTH) return null;
  try {
    const data = JSON.parse(text) as Partial<SaveData> | null;
    if (data?.version !== SAVE_VERSION || !Array.isArray(data.profiles))
      return null;
  } catch {
    return null;
  }
  const save = loadSave({ getItem: () => text, setItem: () => {} });
  return save.profiles.length > 0 ? save : null;
}
