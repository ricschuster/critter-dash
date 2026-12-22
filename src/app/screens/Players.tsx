import { useEffect, useRef, useState } from "preact/hooks";
import { critterSound } from "../../audio/ids";
import { STARTER_SPECIES } from "../../core/critters";
import { CUPS } from "../../core/cups";
import type { Profile } from "../../core/profile";
import { MAX_NAME, MAX_PROFILES } from "../../core/save";
import { Button, Card, CritterFace, Icon, Modal } from "../../ui/kit";
import { Hills } from "../Hills";
import { themeVars } from "../themeColours";
import { useBack } from "../useBack";
import type { ScreenProps } from "./index";

export function Players({ store }: ScreenProps<"players">) {
  const { profiles } = store;
  const [adding, setAdding] = useState(profiles.length === 0);
  /** Taps on a player change them instead of starting the game. */
  const [changing, setChanging] = useState(false);
  const [changed, setChanged] = useState<string | null>(null);
  const player = profiles.find((p) => p.id === changed);
  // The last player can be deleted; then only adding one is left.
  const form = adding || profiles.length === 0;
  useBack(store, form && profiles.length > 0 ? () => setAdding(false) : null);
  return (
    <div class="cd-screen cd-players" style={themeVars("meadow")}>
      <Button
        size="round"
        icon="settings"
        label="Settings"
        class="cd-corner"
        onClick={() => store.go({ id: "settings" })}
      />
      <Hills />
      <h1 class="cd-logo">
        <span>Critter</span> <span>Dash</span>
      </h1>
      {form ? (
        <NewPlayer
          onAdd={(name, face) => store.addPlayer(name, face)}
          onCancel={profiles.length > 0 ? () => setAdding(false) : null}
        />
      ) : (
        <>
          <h2>{changing ? "Change which player?" : "Who is playing?"}</h2>
          <div class="cd-player-grid">
            {profiles.map((p) => (
              <button
                type="button"
                key={p.id}
                class={`cd-card cd-player${changing ? " changing" : ""}`}
                onClick={() =>
                  changing ? setChanged(p.id) : store.selectPlayer(p.id)
                }
              >
                {changing && (
                  <span class="cd-player-edit">
                    <Icon name="edit" size={18} />
                  </span>
                )}
                <CritterFace speciesId={p.face} />
                <b>{p.name}</b>
                <small>{CUPS[p.cup]?.name}</small>
              </button>
            ))}
            {!changing && profiles.length < MAX_PROFILES && (
              <Button
                class="cd-player-add"
                size="tile"
                tone="green"
                icon="plus"
                onClick={() => setAdding(true)}
              >
                New player
              </Button>
            )}
          </div>
          <Button
            icon={changing ? "tick" : "edit"}
            tone={changing ? "green" : "white"}
            onClick={() => setChanging(!changing)}
          >
            {changing ? "Done" : "Change players"}
          </Button>
        </>
      )}
      {player && (
        <ChangePlayer
          key={player.id}
          store={store}
          player={player}
          onClose={() => setChanged(null)}
        />
      )}
    </div>
  );
}

function ChangePlayer({
  store,
  player,
  onClose,
}: {
  store: ScreenProps<"players">["store"];
  player: Profile;
  onClose: () => void;
}) {
  const [name, setName] = useState(player.name);
  useBack(store, onClose);
  const save = () => {
    if (name.trim() === "") return;
    store.renamePlayer(player.id, name);
    onClose();
  };
  return (
    <Modal label={`Change ${player.name}`}>
      <div class="cd-change">
        <span class="cd-change-face">
          <CritterFace speciesId={player.face} />
        </span>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <input
            type="text"
            value={name}
            maxLength={MAX_NAME}
            aria-label="Name"
            autocomplete="off"
            enterkeyhint="done"
            onInput={(e) => setName(e.currentTarget.value)}
          />
        </form>
        <div class="cd-row">
          <Button size="round" icon="back" label="Back" onClick={onClose} />
          <Button
            tone="green"
            class="grow"
            icon="tick"
            disabled={name.trim() === ""}
            onClick={save}
          >
            Save name
          </Button>
        </div>
        <HoldButton
          onHeld={() => {
            onClose();
            store.removePlayer(player.id);
          }}
        >
          Hold to delete
        </HoldButton>
        <small>
          Deleting takes all critters, coins and cups of this player.
        </small>
      </div>
    </Modal>
  );
}

const HOLD_MS = 2000;

/** Acts only after a long press, so that no small finger does it by chance. */
function HoldButton(p: { onHeld: () => void; children: string }) {
  const [held, setHeld] = useState(false);
  const act = useRef(p.onHeld);
  act.current = p.onHeld;
  useEffect(() => {
    if (!held) return;
    const id = setTimeout(() => act.current(), HOLD_MS);
    return () => clearTimeout(id);
  }, [held]);
  const release = () => setHeld(false);
  return (
    <button
      type="button"
      class={`cd-btn coral cd-hold${held ? " held" : ""}`}
      style={{ "--hold": `${HOLD_MS}ms` }}
      onPointerDown={() => setHeld(true)}
      onPointerUp={release}
      onPointerLeave={release}
      onPointerCancel={release}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") setHeld(true);
      }}
      onKeyUp={release}
      onBlur={release}
      onContextMenu={(e) => e.preventDefault()}
    >
      <Icon name="bin" />
      <span class="cd-btn-text">{p.children}</span>
    </button>
  );
}

function NewPlayer(p: {
  onAdd: (name: string, face: string) => void;
  onCancel: (() => void) | null;
}) {
  const [name, setName] = useState("");
  const [face, setFace] = useState(STARTER_SPECIES[0] ?? "");
  const ready = name.trim() !== "";
  return (
    <Card class="cd-new-player">
      <h2>Pick your critter</h2>
      <div class="cd-faces">
        {STARTER_SPECIES.map((s) => (
          <button
            type="button"
            key={s}
            class={`cd-face-pick${s === face ? " on" : ""}`}
            aria-label={s.replaceAll("-", " ")}
            aria-pressed={s === face}
            data-sound={critterSound(s) ?? "select"}
            onClick={() => setFace(s)}
          >
            <CritterFace speciesId={s} />
          </button>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (ready) p.onAdd(name, face);
        }}
      >
        <input
          type="text"
          value={name}
          maxLength={MAX_NAME}
          placeholder="Name your critter"
          aria-label="Name your critter"
          autocomplete="off"
          enterkeyhint="go"
          onInput={(e) => setName(e.currentTarget.value)}
        />
      </form>
      <div class="cd-row">
        {p.onCancel && (
          <Button size="round" icon="back" label="Back" onClick={p.onCancel} />
        )}
        <Button
          tone="green"
          size="big"
          class="grow"
          disabled={!ready}
          hint={ready}
          onClick={() => p.onAdd(name, face)}
        >
          Play
        </Button>
      </div>
    </Card>
  );
}
