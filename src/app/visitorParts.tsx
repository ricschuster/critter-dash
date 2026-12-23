/** The visitor of the day on the screens (styles in visitor.css). */
import { useRef } from "preact/hooks";
import { presentBox } from "../core/modes";
import type { Profile } from "../core/profile";
import {
  GUESTS,
  type Guest,
  guestCritter,
  guestOf,
  presentWaits,
} from "../core/visitor";
import { Card, Coin, CritterFace, Icon } from "../ui/kit";
import { BoxBadge, BoxGains } from "./eventParts";
import { MoreBelow } from "./MoreBelow";
import type { Settlement } from "./raceRun";

export function GuestFace({ guest }: { guest: Guest }) {
  const { speciesId, colour, hat, wear } = guestCritter(guest);
  return (
    <CritterFace speciesId={speciesId} colour={colour} hat={hat} wear={wear} />
  );
}

/** A wrapped present with a bow. */
export function PresentPic({ size }: { size: number }) {
  return (
    <svg
      class="cd-present"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden="true"
    >
      <path
        d="M12 7C9 1 4 2.5 5.5 6 6.3 7.6 9 7.5 12 7.2 15 7.5 17.7 7.6 18.5 6 20 2.5 15 1 12 7z"
        fill="#ffc62e"
        stroke="#d99408"
      />
      <rect x="4" y="11" width="16" height="11" rx="2" fill="#f2568f" />
      <rect x="2.5" y="7" width="19" height="5" rx="1.6" fill="#ff7fb0" />
      <path d="M12 7v15" stroke="#ffc62e" stroke-width="3.2" />
    </svg>
  );
}

/** The present of a day: a box if it has one, else wrapped. */
export function DayPresent({ day, size }: { day: number; size: number }) {
  const box = presentBox(day);
  return box ? <BoxBadge kind={box} size={size} /> : <PresentPic size={size} />;
}

/** Who is there, and whether there is a present for the race. */
export function VisitorCard({
  profile,
  day,
}: {
  profile: Profile;
  day: number;
}) {
  const guest = guestOf(day);
  const waits = presentWaits(profile, day);
  return (
    <Card class="cd-visitor-card">
      <span class="cd-guest-face">
        <GuestFace guest={guest} />
      </span>
      <span class="cd-guest-words">
        <b>{guest.name}</b>
        <small>{waits ? "Race with me!" : "Race again?"}</small>
      </span>
      {waits && (
        <span class="cd-guest-gift" role="img" aria-label="A present for you">
          <DayPresent day={day} size={48} />
        </span>
      )}
    </Card>
  );
}

/** The present on its own, so it is clear that it is not for the place. */
export function VisitGains({ settlement: s }: { settlement: Settlement }) {
  if (s.ref.mode !== "visit") return null;
  const { present, coins, boxes, special } = s.outcome;
  const guest = guestOf(s.ref.day);
  const { met } = s.outcome.profile.visitor;
  const fresh = !s.before.visitor.met.includes(guest.id);
  return (
    <Card class="cd-gains cd-gains-visit">
      <span class="cd-guest-face">
        <GuestFace guest={guest} />
      </span>
      <span class="cd-guest-words">
        <b>{present ? "A present!" : "That was fun!"}</b>
        <span class="cd-guest-won">
          {present && <PresentPic size={34} />}
          <span class="cd-gain">
            <Coin size={28} />+{coins}
          </span>
          <BoxGains boxes={boxes} special={special} size={34} />
        </span>
      </span>
      {fresh && (
        <span class="cd-guest-new">
          <Icon name="album" size={20} />
          {met.length}/{GUESTS.length}
        </span>
      )}
    </Card>
  );
}

/** A photo of every guest met; the others are still a surprise. */
export function GuestBook({ profile }: { profile: Profile }) {
  const list = useRef<HTMLDivElement>(null);
  const { met } = profile.visitor;
  // The ones met first, so that a new book does not start with gaps.
  const photos = [
    ...met.flatMap((id) => GUESTS.find((g) => g.id === id) ?? []),
    ...Array.from({ length: GUESTS.length - met.length }, () => null),
  ];
  return (
    <div class="cd-guests-list">
      <div class="cd-guests cd-scroll" ref={list}>
        {photos.map((guest, i) => (
          <figure
            key={guest?.id ?? i}
            class={guest ? "met" : ""}
            {...(!guest && { "aria-hidden": true })}
          >
            <span>{guest ? <GuestFace guest={guest} /> : "?"}</span>
            <figcaption>{guest?.name ?? ""}</figcaption>
          </figure>
        ))}
      </div>
      <MoreBelow of={list} />
    </div>
  );
}
