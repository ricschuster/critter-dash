/** The friends page: all of them, the missing ones as shadows to win. */
import { useRef } from "preact/hooks";
import { colourHex, NATURAL } from "../../core/cosmetics";
import { type FriendGoal, friendGoals } from "../../core/friends";
import { levelOf, looksOf } from "../../core/friendship";
import { activeOwned, findOwned, type Profile } from "../../core/profile";
import { Button, CritterFace, HeartLevel, Icon, Modal } from "../../ui/kit";
import { friendWords } from "../friendWords";
import { MoreBelow } from "../MoreBelow";
import type { Screen } from "../screen";
import type { GameStore } from "../store";
import { useToday } from "../today";
import { useBack } from "../useBack";

/** How far a friend is; a filled bar with the count on it. */
export function FriendBar({ goal }: { goal: FriendGoal }) {
  return (
    <span
      class="cd-friend-bar"
      role="img"
      aria-label={`${goal.have} of ${goal.need}`}
    >
      <i style={{ width: `${(100 * goal.have) / Math.max(1, goal.need)}%` }} />
      <small>
        {goal.have}/{goal.need}
      </small>
    </span>
  );
}

const tint = (speciesId: string) => ({
  "--fur": colourHex(speciesId, NATURAL),
});

/** The friend who comes next, wide and inviting. */
export function NextFriend(p: { goal: FriendGoal; onOpen: () => void }) {
  const words = friendWords(p.goal);
  return (
    <button
      type="button"
      class="cd-next-friend"
      style={tint(p.goal.speciesId)}
      aria-label={`Next friend: ${words.long}`}
      onClick={p.onOpen}
    >
      <span class="cd-shadow">
        <CritterFace speciesId={p.goal.speciesId} />
      </span>
      <span class="cd-next-words">
        <b>Who comes next?</b>
        <span class="cd-next-way">
          <Icon name={words.icon} size={22} />
          <FriendBar goal={p.goal} />
        </span>
      </span>
      <Icon name="right" size={24} />
    </button>
  );
}

export function FriendGrid(p: {
  profile: Profile;
  onOpen: (goal: FriendGoal) => void;
}) {
  const list = useRef<HTMLDivElement>(null);
  const racer = activeOwned(p.profile).speciesId;
  const day = useToday();
  return (
    <div class="cd-friends-list">
      <div class="cd-friends cd-scroll" ref={list}>
        {friendGoals(p.profile, day).map((goal) => {
          const { speciesId } = goal;
          const mine = findOwned(p.profile, speciesId);
          const words = friendWords(goal);
          return (
            <button
              type="button"
              key={speciesId}
              class={`cd-friend-tile${mine ? " won" : ""}${goal.open ? "" : " far"}`}
              style={tint(speciesId)}
              data-friend={speciesId}
              aria-label={
                mine
                  ? `${mine.name}, friends level ${levelOf(mine)}${speciesId === racer ? ", your racer" : ""}`
                  : `Not here yet: ${words.long}`
              }
              onClick={() => p.onOpen(goal)}
            >
              <span class="cd-friend-face">
                <span class={mine ? "" : "cd-shadow"}>
                  {mine ? (
                    <CritterFace
                      speciesId={speciesId}
                      colour={colourHex(speciesId, mine.colour)}
                      hat={mine.hat}
                      wear={mine.wear}
                      pattern={looksOf(mine).includes("pattern")}
                    />
                  ) : (
                    <CritterFace speciesId={speciesId} />
                  )}
                </span>
              </span>
              {mine ? (
                <>
                  <b
                    class={
                      looksOf(mine).includes("plate") ? "cd-gold-name" : ""
                    }
                  >
                    {mine.name}
                  </b>
                  <span class="cd-friend-heart">
                    <HeartLevel level={levelOf(mine)} />
                  </span>
                </>
              ) : (
                <>
                  <span class="cd-friend-way">
                    <Icon name={words.icon} size={16} />
                    {words.short}
                  </span>
                  {goal.open ? (
                    <FriendBar goal={goal} />
                  ) : (
                    <Icon name="lock" size={16} />
                  )}
                </>
              )}
              {speciesId === racer && (
                <span class="cd-friend-racer">
                  <Icon name="flag" size={16} />
                </span>
              )}
            </button>
          );
        })}
      </div>
      <MoreBelow of={list} />
    </div>
  );
}

/** Who it may be, what to do for it, and the way there. */
export function MissingFriend(p: {
  store: GameStore;
  goal: FriendGoal;
  onClose: () => void;
}) {
  const { goal } = p;
  const words = friendWords(goal);
  useBack(p.store, p.onClose);
  const go = (screen: Screen) => {
    p.onClose();
    p.store.go(screen);
  };
  return (
    <Modal label="Who is it?">
      <div class="cd-sheet cd-missing" style={tint(goal.speciesId)}>
        <Button
          size="round"
          icon="close"
          label="Close"
          class="cd-sheet-close"
          onClick={p.onClose}
        />
        <span class="cd-missing-pic cd-shadow">
          <CritterFace speciesId={goal.speciesId} />
        </span>
        <h2>Who is it?</h2>
        <p>{words.long}</p>
        <FriendBar goal={goal} />
        {goal.open ? (
          <Button
            tone="green"
            size="big"
            icon={words.go.icon}
            class="cd-sheet-act"
            onClick={() => go(words.go.screen)}
          >
            {words.go.label}
          </Button>
        ) : (
          <p class="cd-missing-later">
            <Icon name="lock" size={18} /> Opens later
          </p>
        )}
      </div>
    </Modal>
  );
}
