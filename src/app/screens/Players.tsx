import { useState } from "preact/hooks";
import { SPECIES } from "../../core/critters";
import { CUPS } from "../../core/cups";
import { MAX_NAME, MAX_PROFILES } from "../../core/save";
import { Button, Card, CritterFace } from "../../ui/kit";
import { Hills } from "../Hills";
import { themeVars } from "../themeColours";
import type { ScreenProps } from "./index";

export function Players({ store }: ScreenProps<"players">) {
  const { profiles } = store;
  const [adding, setAdding] = useState(profiles.length === 0);
  return (
    <div class="cd-screen cd-players" style={themeVars("meadow")}>
      <Hills />
      <h1 class="cd-logo">
        <span>Critter</span> <span>Dash</span>
      </h1>
      {adding ? (
        <NewPlayer
          onAdd={(name, face) => store.addPlayer(name, face)}
          onCancel={profiles.length > 0 ? () => setAdding(false) : null}
        />
      ) : (
        <>
          <h2>Who is playing?</h2>
          <div class="cd-player-grid">
            {profiles.map((p) => (
              <button
                type="button"
                key={p.id}
                class="cd-card cd-player"
                onClick={() => store.selectPlayer(p.id)}
              >
                <CritterFace speciesId={p.face} />
                <b>{p.name}</b>
                <small>{CUPS[p.cup]?.name}</small>
              </button>
            ))}
            {profiles.length < MAX_PROFILES && (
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
        </>
      )}
    </div>
  );
}

function NewPlayer(p: {
  onAdd: (name: string, face: string) => void;
  onCancel: (() => void) | null;
}) {
  const [name, setName] = useState("");
  const [face, setFace] = useState(SPECIES[0]?.id ?? "");
  const ready = name.trim() !== "";
  return (
    <Card class="cd-new-player">
      <div class="cd-faces">
        {SPECIES.map((s) => (
          <button
            type="button"
            key={s.id}
            class={`cd-face-pick${s.id === face ? " on" : ""}`}
            aria-label={s.id.replaceAll("-", " ")}
            aria-pressed={s.id === face}
            onClick={() => setFace(s.id)}
          >
            <CritterFace speciesId={s.id} />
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
          placeholder="Your name"
          aria-label="Your name"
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
