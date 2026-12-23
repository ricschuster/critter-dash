/** Pieces of the event of the week (styles in event.css). */
import {
  BOX_NAMES,
  type BoxKind,
  type WonSpecial,
  wonKinds,
} from "../core/boxKinds";
import {
  EVENT_BOXES,
  type EventId,
  eventDaysLeft,
  eventOf,
  eventPlace,
  type GameEvent,
} from "../core/modes";
import { eventDone, type Profile } from "../core/profile";
import { boxFestival } from "../core/season";
import type { Worn } from "../core/types";
import { BoxPic, Card, CritterFace, GadgetPic, Icon } from "../ui/kit";
import { today } from "./today";

interface FaceLook {
  speciesId: string;
  hat?: string;
  wear?: Worn;
}

/** Whom the picture shows; the first is the largest. */
const FACES: Record<EventId, readonly FaceLook[]> = {
  "piggy-parade": [{ speciesId: "pig", hat: "top-hat" }],
  "giant-race": [{ speciesId: "beaver" }, { speciesId: "hare" }],
  "turbo-day": [{ speciesId: "fox" }],
  "penguin-party": [{ speciesId: "penguin", wear: { neck: "red-scarf" } }],
  "gadget-storm": [],
  "costume-ball": [
    {
      speciesId: "otter",
      hat: "wizard-hat",
      wear: { neck: "bow-tie", face: "star-glasses" },
    },
  ],
  "tiny-race": [
    { speciesId: "fox" },
    { speciesId: "beaver" },
    { speciesId: "hare" },
  ],
  "lion-kings": [{ speciesId: "lion", hat: "crown" }],
};
const STORM = ["comet-carrot", "cloud-whale", "beetle-wings"];

/** The event in a picture; it fills the box it is in. */
export function EventPic({ event }: { event: GameEvent }) {
  return (
    <span class={`cd-event-pic ${event.id}`} aria-hidden="true">
      {event.id === "turbo-day" && <Icon name="bolt" size={60} />}
      {FACES[event.id].map((look) => (
        <CritterFace key={look.speciesId} {...look} />
      ))}
      {event.id === "gadget-storm" &&
        STORM.map((id) => <GadgetPic key={id} id={id} />)}
    </span>
  );
}

export function DaysLeft({ week, day }: { week: number; day: number }) {
  const days = eventDaysLeft(week, day);
  return (
    <span class="cd-event-days">
      <Icon name="clock" size={20} />
      {days === 1 ? "Last day!" : `${days} days left`}
    </span>
  );
}

/** A box of a kind, as it looks on the Boxes screen. */
export function BoxBadge({ kind, size }: { kind: BoxKind; size: number }) {
  return (
    <span class="cd-box-badge" role="img" aria-label={BOX_NAMES[kind]}>
      <BoxPic kind={kind} size={size} festival={boxFestival(today())} />
    </span>
  );
}

/** Among the prizes of a race: every kind of box it brought. */
export function BoxGains(p: {
  boxes: number;
  special: WonSpecial;
  size: number;
}) {
  return (
    <>
      {wonKinds(p.boxes, p.special).map(({ kind, n }) => (
        <span key={kind} class="cd-gain cd-gain-box">
          <BoxBadge kind={kind} size={p.size} />+{n}
        </span>
      ))}
    </>
  );
}

/** What the first time through a round of an event brings. */
export const roundBox = (round: number): BoxKind =>
  (Object.keys(EVENT_BOXES[round] ?? {})[0] as BoxKind | undefined) ??
  "surprise";

export const roundNeed = (round: number): string =>
  eventPlace(round) === 1 ? "Win!" : "Top 3";

/** The box of a round, or a tick over it once it is won. */
export function RoundPrize(p: { round: number; done: boolean; size: number }) {
  return (
    <span class={`cd-round-prize${p.done ? " done" : ""}`}>
      <BoxBadge kind={roundBox(p.round)} size={p.size} />
      {p.done && (
        <i role="img" aria-label="Done">
          <Icon name="tick" size={18} />
        </i>
      )}
    </span>
  );
}

/** On the setup: which round, and what it takes to win its box. */
export function EventCard(p: {
  profile: Profile;
  week: number;
  round: number;
}) {
  return (
    <Card class="cd-event-card">
      <EventPic event={eventOf(p.week)} />
      <span class="cd-guest-words">
        <b>Round {p.round + 1}</b>
        <small>{roundNeed(p.round)}</small>
      </span>
      <RoundPrize
        round={p.round}
        done={eventDone(p.profile, p.week) > p.round}
        size={38}
      />
    </Card>
  );
}
