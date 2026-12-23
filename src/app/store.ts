/**
 * The game's state outside a race: the save, who is playing and which screen
 * shows. Every change to a profile is written to the save at once.
 */
import { awardAlbum } from "../core/album";
import type { Profile } from "../core/profile";
import {
  cleanName,
  createProfile,
  loadSave,
  MAX_PROFILES,
  type SaveData,
  type SaveStorage,
  type Unread,
  writeSave,
} from "../core/save";
import { endingDue } from "./hints";
import { parentOf } from "./history";
import type { Screen } from "./screen";

/** Nothing can be written now, or what was there could not be read. */
export type SaveTrouble = { kind: "unsaved" } | ({ kind: "unread" } & Unread);

export class GameStore {
  private save: SaveData;
  private playerId: string | null = null;
  private current: Screen = { id: "players" };
  private readonly listeners = new Set<() => void>();
  private readonly backStoppers: (() => void)[] = [];
  /** Stickers of the player that no toast has shown yet. */
  private news: string[] = [];
  /** What a parent should know about the save, until they have seen it. */
  private worry: SaveTrouble | null = null;
  /** Said once a session, not after each change. */
  private warned = false;
  private readonly holdListeners = new Set<() => void>();

  constructor(private readonly storage: SaveStorage) {
    this.save = loadSave(storage, (unread) => {
      this.worry = { kind: "unread", ...unread };
    });
    // What an old save has already reached is given as one batch.
    if (this.save.profiles.some((p) => awardAlbum(p) !== p))
      this.setProfiles(this.save.profiles);
    if (this.save.profiles.length > 0) this.askToKeep();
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
    if (this.closeTop()) return;
    const to = parentOf(this.current, this.profile);
    if (to) this.go(to);
  }

  /** Calls what holds back, if anything does. */
  closeTop(): boolean {
    const stopper = this.backStoppers.at(-1);
    stopper?.();
    return stopper !== undefined;
  }

  /** Something open on the screen takes the next back. */
  get backHeld(): boolean {
    return this.backStoppers.length > 0;
  }

  /** Told when back is held or released. */
  subscribeHolds(listener: () => void): () => void {
    this.holdListeners.add(listener);
    return () => {
      this.holdListeners.delete(listener);
    };
  }

  /** While kept, back calls this instead (see useBack); returns the release. */
  holdBack(stopper: () => void): () => void {
    this.backStoppers.push(stopper);
    this.holdsChanged();
    return () => {
      const i = this.backStoppers.indexOf(stopper);
      if (i >= 0) this.backStoppers.splice(i, 1);
      this.holdsChanged();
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
    if (this.save.profiles.length === 1) this.askToKeep();
    this.selectPlayer(profile.id);
    return true;
  }

  selectPlayer(id: string): void {
    if (!this.save.profiles.some((p) => p.id === id)) return;
    this.playerId = id;
    this.news = [];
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
    this.setProfiles(save.profiles);
    this.news = [];
    if (save.profiles.length > 0) this.askToKeep();
    const only = save.profiles.length === 1 ? save.profiles[0] : undefined;
    this.playerId = only?.id ?? null;
    this.go({ id: only ? "home" : "players" });
    return true;
  }

  get trouble(): SaveTrouble | null {
    return this.worry;
  }

  /** Seen, or a copy is made: not said again. */
  dismissTrouble(): void {
    this.worry = null;
    this.changed();
  }

  get hasNews(): boolean {
    return this.news.length > 0;
  }

  /** The new stickers, for one toast. */
  takeNews(): string[] {
    const { news } = this;
    this.news = [];
    return news;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** With something to lose, asks the browser not to clear it. */
  private askToKeep(): void {
    const { storage } = globalThis.navigator ?? {};
    if (!storage?.persist) return;
    const kept = storage.persisted?.() ?? Promise.resolve(false);
    kept.then((yes) => yes || storage.persist()).catch(() => {});
  }

  private holdsChanged(): void {
    for (const listener of [...this.holdListeners]) listener();
  }

  /** Every change comes through here, so stickers are given wherever due. */
  private setProfiles(profiles: Profile[]): void {
    const had = this.profile?.album.earned;
    this.save = { ...this.save, profiles: profiles.map((p) => awardAlbum(p)) };
    const has = this.profile?.album.earned;
    if (had && has) this.news.push(...has.filter((id) => !had.includes(id)));
    if (writeSave(this.storage, this.save)) {
      // It was only for a moment.
      if (this.worry?.kind === "unsaved") this.worry = null;
    } else if (!this.warned) {
      this.warned = true;
      // An old save that could not be read is the greater loss.
      this.worry ??= { kind: "unsaved" };
    }
  }

  private changed(): void {
    for (const listener of [...this.listeners]) listener();
  }
}
