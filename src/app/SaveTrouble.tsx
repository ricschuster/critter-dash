/**
 * A word for the parent when the save cannot be written or read. It asks for
 * nothing: the game goes on beside it, and it comes once a session.
 */
import { useState } from "preact/hooks";
import { Button } from "../ui/kit";
import { copyOf, keepCopy } from "./keepCopy";
import { inApp } from "./native";
import type { GameStore, SaveTrouble as Trouble } from "./store";

function words(trouble: Trouble): string {
  if (trouble.kind === "unsaved")
    return "this device cannot save the game now, so keep a copy of it.";
  return trouble.newer
    ? "the saved game is from a newer version, so keep a copy of it."
    : "the saved game could not be opened, so keep a copy of it.";
}

export function SaveTrouble({ store }: { store: GameStore }) {
  const [failed, setFailed] = useState(false);
  const { trouble } = store;
  if (!trouble) return null;
  const keep = () => {
    setFailed(false);
    const text = trouble.kind === "unread" ? trouble.text : copyOf(store);
    void keepCopy(text).then((ok) =>
      ok ? store.dismissTrouble() : setFailed(true),
    );
  };
  return (
    <div class="cd-card cd-trouble" role="status">
      <p>
        <b>For a parent:</b> {words(trouble)}
      </p>
      <div class="cd-row">
        <Button tone="blue" class="grow" onClick={keep}>
          {failed ? "Try again" : inApp() ? "Share a copy" : "Download a copy"}
        </Button>
        <Button
          size="round"
          icon="close"
          label="Close"
          sound="back"
          onClick={() => store.dismissTrouble()}
        />
      </div>
    </div>
  );
}
