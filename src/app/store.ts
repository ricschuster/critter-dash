/**
 * The game's state outside a race: the save, who is playing and which screen
 * shows. Every change to a profile is written to the save at once.
 */
import type { Profile } from "../core/profile";
import {
  cleanName,
  createProfile,
  loadSave,
  MAX_PROFILES,
  type SaveData,
  type SaveStorage,
  writeSave,
} from "../core/save";
import { endingDue } from "./hints";
import { parentOf } from "./history";
import type { Screen } from "./screen";

export class GameStore {
  private save: SaveData;
  private playerId: string | null = null;
  private current: Screen = { id: "players" };
  private readonly listeners = new Set<() => void>();
  private readonly backStoppers: (() => void)[] = [];

  constructor(private readonly storage: SaveStorage) {
    this.save = loadSave(storage);
    const only = this.save.profiles[0];
    if (only && this.save.profiles.length === 1) {
      this.playerId = only.id;
      this.go({ id: "home" });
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

  /** Home leads by way of the big celebration when that is still to come. */
  go(screen: Screen): void {
    const { profile } = this;
    this.current =
      screen.id === "home" && profile && endingDue(profile)
        ? { id: "ending" }
        : screen;
    this.changed();
  }

  /** One screen back, unless something open on the screen takes it. */
  back(): void {
    const stopper = this.backStoppers.at(-1);
    if (stopper) {
      stopper();
      return;
    }
    const to = parentOf(this.current, this.profile);
    if (to) this.go(to);
  }

  /** While kept, back calls this instead (see useBack); returns the release. */
  holdBack(stopper: () => void): () => void {
    this.backStoppers.push(stopper);
    return () => {
      const i = this.backStoppers.indexOf(stopper);
      if (i >= 0) this.backStoppers.splice(i, 1);
    };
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

  /** An action on several players at once (a family race), in one write. */
  updateAll(action: (profiles: Profile[]) => Profile[]): void {
    const before = this.save.profiles;
    const after = action(before);
    if (after === before) return;
    this.setProfiles(after);
    this.changed();
  }

  /** Adds a player and goes home with them; false when all places are taken. */
  addPlayer(name: string, face: string): boolean {
    if (this.save.profiles.length >= MAX_PROFILES) return false;
    const profile = createProfile(name, face);
    this.setProfiles([...this.save.profiles, profile]);
    // With something to lose, ask the browser not to clear it. Once is enough.
    if (this.save.profiles.length === 1)
      navigator.storage?.persist?.().catch(() => {});
    this.selectPlayer(profile.id);
    return true;
  }

  selectPlayer(id: string): void {
    if (!this.save.profiles.some((p) => p.id === id)) return;
    this.playerId = id;
    this.go({ id: "home" });
  }

  renamePlayer(id: string, name: string): void {
    this.setProfiles(
      this.save.profiles.map((p) =>
        p.id === id ? { ...p, name: cleanName(name) } : p,
      ),
    );
    this.changed();
  }

  removePlayer(id: string): void {
    this.setProfiles(this.save.profiles.filter((p) => p.id !== id));
    if (this.playerId === id) this.playerId = null;
    this.changed();
  }

  /** Puts a loaded copy in place of all players; false when storage refused. */
  replaceSave(save: SaveData): boolean {
    if (!writeSave(this.storage, save)) return false;
    this.save = save;
    const only = save.profiles.length === 1 ? save.profiles[0] : undefined;
    this.playerId = only?.id ?? null;
    this.go({ id: only ? "home" : "players" });
    return true;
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
