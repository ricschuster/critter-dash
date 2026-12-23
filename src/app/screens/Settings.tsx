import { useRef, useState } from "preact/hooks";
import { play } from "../../audio/effects";
import { setSoundSettings, soundSettings } from "../../audio/mixer";
import { SAVE_VERSION, type SaveData } from "../../core/save";
import { exportSave, importSave } from "../../core/saveCopy";
import { buzz, isBuzzOn, setBuzz } from "../../ui/haptics";
import { Button, Card, Icon, type IconName, Modal, TopBar } from "../../ui/kit";
import { isCalm, setCalm } from "../../view/calm";
import { Hills } from "../Hills";
import { inApp, shareFile } from "../native";
import type { GameStore } from "../store";
import { themeVars } from "../themeColours";
import { useBack } from "../useBack";
import type { ScreenProps } from "./index";

export function Settings({ store }: ScreenProps<"settings">) {
  const [{ music, sounds }, setSound] = useState(soundSettings);
  const [calm, setCalmNow] = useState(isCalm);
  const [buzzes, setBuzzNow] = useState(isBuzzOn);
  /** A file just read, waiting for the word to replace the players. */
  const [found, setFound] = useState<SaveData | null>(null);
  const [note, setNote] = useState("");
  useBack(store, found && (() => setFound(null)));
  return (
    <div class="cd-screen cd-settings" style={themeVars("meadow")}>
      <Hills />
      <TopBar title="Settings" onBack={() => store.back()} />
      <div class="cd-settings-body">
        <Card class="cd-settings-card">
          <Switch
            icon={music ? "music" : "mute"}
            label="Music"
            on={music}
            onChange={(on) => {
              setSoundSettings({ music: on });
              setSound(soundSettings());
            }}
          />
          <Switch
            icon={sounds ? "sound" : "mute"}
            label="Sounds"
            on={sounds}
            onChange={(on) => {
              setSoundSettings({ sounds: on });
              setSound(soundSettings());
            }}
          />
          <Switch
            icon="buzz"
            label="Buzz"
            on={buzzes}
            onChange={(on) => {
              setBuzz(on);
              setBuzzNow(on);
              // Felt at once when switched on.
              buzz("gadget");
            }}
          />
          <Switch
            icon="bolt"
            label="Calm effects"
            on={calm}
            onChange={(on) => {
              setCalm(on);
              setCalmNow(on);
            }}
          />
          <small>Less shaking, confetti and pulsing.</small>
        </Card>
        <SaveCopy
          store={store}
          note={note}
          onRead={(save) => {
            setFound(save);
            setNote(
              save
                ? ""
                : "That file is not a Critter Dash save. Nothing has changed.",
            );
          }}
        />
        <Card class="cd-settings-card cd-about">
          <h2>About</h2>
          <p>Critter Dash {__APP_VERSION__}</p>
          <small>
            Code: PolyForm Noncommercial 1.0.0. Art, music and text: CC BY-NC
            4.0. Built with Three.js and Preact (MIT).
          </small>
          <b>Everything stays on this device.</b>
        </Card>
      </div>
      {/* Beside the scrolling body, so that it covers the whole screen. */}
      {found && (
        <LoadQuestion
          found={found}
          onCancel={() => setFound(null)}
          onReplace={() => {
            setFound(null);
            if (!store.replaceSave(found))
              setNote("This device could not keep it. Nothing has changed.");
          }}
        />
      )}
    </div>
  );
}

function Switch(p: {
  icon: IconName;
  label: string;
  on: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <button
      type="button"
      class="cd-switch"
      aria-pressed={p.on}
      onClick={() => {
        p.onChange(!p.on);
        // After the change, so that switching sounds on can be heard.
        play(p.on ? "toggle-off" : "toggle-on");
      }}
    >
      <Icon name={p.icon} size={26} />
      <span>{p.label}</span>
      <b aria-hidden="true">{p.on ? "On" : "Off"}</b>
    </button>
  );
}

const SHARE_FAILED = "The save could not be shared. Nothing has changed.";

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

function SaveCopy({
  store,
  note,
  onRead,
}: {
  store: GameStore;
  note: string;
  /** Null for a file that is no save. */
  onRead: (save: SaveData | null) => void;
}) {
  const file = useRef<HTMLInputElement>(null);
  const [failed, setFailed] = useState(false);
  const app = inApp();
  const keep = () => {
    const text = exportSave({
      version: SAVE_VERSION,
      profiles: [...store.profiles],
    });
    setFailed(false);
    // The app's web view cannot download.
    if (app) void shareFile(saveName(), text).then((ok) => setFailed(!ok));
    else download(text);
  };
  return (
    <Card class="cd-settings-card">
      <h2>Save copy</h2>
      <div class="cd-row">
        <Button
          tone="blue"
          class="grow"
          disabled={store.profiles.length === 0}
          onClick={keep}
        >
          {app ? "Share" : "Download"}
        </Button>
        <Button class="grow" onClick={() => file.current?.click()}>
          Load a file
        </Button>
      </div>
      <input
        ref={file}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={(e) => {
          const input = e.currentTarget;
          const chosen = input.files?.[0];
          if (!chosen) return;
          setFailed(false);
          void chosen
            .text()
            .then(importSave, () => null)
            .then((save) => {
              onRead(save);
              // Cleared, so that the same file can be picked again.
              input.value = "";
            });
        }}
      />
      {(failed || note) && <p role="status">{failed ? SHARE_FAILED : note}</p>}
    </Card>
  );
}

function LoadQuestion(p: {
  found: SaveData;
  onCancel: () => void;
  onReplace: () => void;
}) {
  const count = p.found.profiles.length;
  const players = `${count} ${count === 1 ? "player" : "players"}`;
  return (
    <Modal label="Load this save?">
      <h2>Load {players}?</h2>
      <ul class="cd-names">
        {p.found.profiles.map((profile) => (
          <li key={profile.id}>{profile.name}</li>
        ))}
      </ul>
      <p>This replaces all players on this device.</p>
      <div class="cd-row">
        <Button class="grow" sound="back" onClick={p.onCancel}>
          Cancel
        </Button>
        <Button tone="coral" class="grow" onClick={p.onReplace}>
          Replace
        </Button>
      </div>
    </Modal>
  );
}
