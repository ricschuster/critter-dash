/** The event of the week: what it is, its three rounds, and what comes next. */
import { useMemo, useRef } from "preact/hooks";
import { eventOf, eventTrack } from "../../core/modes";
import { EVENT_ROUNDS, eventDone } from "../../core/profile";
import { festivalOf, nextFestival, weekOf } from "../../core/season";
import { Card, Icon, TopBar } from "../../ui/kit";
import { TokenPic } from "../../ui/kit/festive";
import { TrackStrip } from "../../ui/TrackStrip";
import { DaysLeft, EventPic, RoundPrize, roundNeed } from "../eventParts";
import { festivalLine } from "../festivalWords";
import { Hills } from "../Hills";
import { MoreBelow } from "../MoreBelow";
import { themeVars } from "../themeColours";
import { useToday } from "../today";
import type { ScreenProps } from "./index";

export function Event({ store, profile }: ScreenProps<"event">) {
  const day = useToday();
  const week = weekOf(day);
  const event = eventOf(week);
  const next = eventOf(week + 1);
  const done = eventDone(profile, week);
  const { cup } = profile;
  const list = useRef<HTMLDivElement>(null);
  const tracks = useMemo(
    () =>
      Array.from(
        { length: EVENT_ROUNDS },
        (_, round) => eventTrack(week, round, cup).track,
      ),
    [week, cup],
  );
  return (
    <div
      class="cd-screen cd-event"
      style={themeVars(tracks[0]?.theme ?? "meadow")}
    >
      <Hills />
      <TopBar
        title={event.name}
        coins={profile.coins}
        onBack={() => store.back()}
      />
      <div class="cd-event-body" ref={list}>
        <Card class="cd-event-head">
          <EventPic event={event} />
          <span class="cd-event-words">
            <b>{event.words}</b>
            <DaysLeft week={week} day={day} />
          </span>
        </Card>
        <div class="cd-event-rounds">
          {tracks.map((track, round) => {
            const open = round <= done;
            const now = round === done;
            return (
              <button
                type="button"
                key={track.id}
                class={`cd-round${open ? "" : " shut"}${now ? " hint" : ""}`}
                aria-label={`Round ${round + 1}: ${track.name}, ${roundNeed(round)}`}
                disabled={!open}
                data-sound="select"
                style={themeVars(track.theme)}
                onClick={() =>
                  store.go({
                    id: "setup",
                    ref: { mode: "event", week, round },
                  })
                }
              >
                <span class="cd-round-track">
                  <TrackStrip track={track} />
                  <b class="cd-round-n">
                    {open ? round + 1 : <Icon name="lock" size={22} />}
                  </b>
                </span>
                <span class="cd-round-foot">
                  <span class="cd-round-need">
                    <Icon
                      name={round === EVENT_ROUNDS - 1 ? "trophy" : "medal"}
                      size={26}
                    />
                    {roundNeed(round)}
                  </span>
                  <RoundPrize round={round} done={round < done} size={34} />
                </span>
              </button>
            );
          })}
        </div>
        <Card class="cd-event-next">
          <EventPic event={next} />
          <span class="cd-event-words">
            <span>
              Next week: <b>{next.name}</b>
            </span>
          </span>
          {!festivalOf(day) && (
            <button
              type="button"
              class="cd-to-festival"
              onClick={() => store.go({ id: "festival", from: "event" })}
            >
              <TokenPic festival={nextFestival(day).id} size={32} />
              <span>{festivalLine(day)}</span>
              <Icon name="right" size={20} />
            </button>
          )}
        </Card>
      </div>
      <MoreBelow of={list} />
    </div>
  );
}
