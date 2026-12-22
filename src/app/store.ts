/**
 * The game's state outside a race: the save, who is playing and which screen
 * shows. Every change to a profile is written to the save at once.
 */
import type { Profile } from "../core/profile";
import {
  createProfile,
  loadSave,
  MAX_PROFILES,
  type SaveData,
  type SaveStorage,
  writeSave,
} from "../core/save";
import type { Screen } from "./screen";

export class GameStore {
  private save: SaveData;
  private playerId: string | null = null;
  private current: Screen = { id: "players" };
  private readonly listeners = new Set<() => void>();

  constructor(private readonly storage: SaveStorage) {
    this.save = loadSave(storage);
    const only = this.save.profiles[0];
    if (only && this.save.profiles.length === 1) {
      this.playerId = only.id;
      this.current = { id: "home" };
    }
  }

  get screen(): Screen {
    return this.current;
  }

  get profiles(): readonly Profile[] {
    return this.save.profiles;
  }

  /** The player in the game; undefined until one is picked. */
  get profile(): Profile | undefined {
    return this.save.profiles.find((p) => p.id === this.playerId);
  }

  go(screen: Screen): void {
    this.current = screen;
    this.changed();
  }

  /** Runs a core action (`applyTraining`, `buyGadget`, ...) and saves it. */
  update(action: (p: Profile) => Profile): void {
    const before = this.profile;
    if (!before) return;
    const after = action(before);
    if (after === before) return;
    this.setProfiles(this.save.profiles.map((p) => (p === before ? after : p)));
    this.changed();
  }

  /** Adds a player and goes home with them; false when all places are taken. */
  addPlayer(name: string, face: string): boolean {
    if (this.save.profiles.length >= MAX_PROFILES) return false;
    const profile = createProfile(name, face);
    this.setProfiles([...this.save.profiles, profile]);
    this.selectPlayer(profile.id);
    return true;
  }

  selectPlayer(id: string): void {
    if (!this.save.profiles.some((p) => p.id === id)) return;
    this.playerId = id;
    this.go({ id: "home" });
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private setProfiles(profiles: Profile[]): void {
    this.save = { ...this.save, profiles };
    writeSave(this.storage, this.save);
  }

  private changed(): void {
    for (const listener of [...this.listeners]) listener();
  }
}
