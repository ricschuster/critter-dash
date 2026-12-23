/** The words, the picture and the way to a friend not won yet. */
import { CUPS } from "../core/cups";
import type { FriendGoal } from "../core/friends";
import { findFestival } from "../core/season";
import type { IconName } from "../ui/kit/icons";
import type { Screen } from "./screen";

export interface FriendWords {
  icon: IconName;
  /** On the small card. */
  short: string;
  /** What is counted, after "4 of 10"; left out where a number says it all. */
  unit?: string;
  /** In the window: what to do. */
  long: string;
  /** Where to do it, and the button that leads there. */
  go: { label: string; icon: IconName; screen: Screen };
}

export function friendWords(goal: FriendGoal): FriendWords {
  const { source, cup, need, festival, open } = goal;
  switch (source) {
    case "start":
    case "cup": {
      const name = CUPS[cup ?? 0]?.name ?? "";
      return {
        icon: "trophy",
        short: name,
        long: `Win the ${name}`,
        go: { label: "Race", icon: "flag", screen: { id: "cups", cup } },
      };
    }
    case "trail":
      return {
        icon: "medal",
        short: `${need} trail golds`,
        unit: "trail golds",
        long: `Win ${need} gold medals on Skill Trails`,
        go: { label: "Skill Trails", icon: "flag", screen: { id: "trails" } },
      };
    case "relay":
      return {
        icon: "medal",
        short: `${need} relay golds`,
        unit: "relay golds",
        long: `Win ${need} gold medals in the Relay`,
        go: { label: "Relay", icon: "flag", screen: { id: "relays" } },
      };
    case "stickers":
      return {
        icon: "album",
        short: `${need} stickers`,
        unit: "stickers",
        long: `Get ${need} stickers`,
        go: {
          label: "My stickers",
          icon: "album",
          screen: { id: "album", tab: "stickers" },
        },
      };
    case "stars":
      return {
        icon: "star",
        short: `${need} stars`,
        unit: "stars",
        long: `Win ${need} stars in the Star Cups`,
        go: {
          label: "Star Cups",
          icon: "star",
          screen: { id: "cups", star: true },
        },
      };
    case "boxes":
      return {
        icon: "box",
        short: `${need} boxes`,
        unit: "boxes",
        long: `Open ${need} boxes`,
        go: { label: "Boxes", icon: "box", screen: { id: "box" } },
      };
    case "wear":
      return {
        icon: "hat",
        short: `${need} to wear`,
        unit: "things",
        long: `Own ${need} things to wear`,
        go: {
          label: "Shop",
          icon: "shop",
          screen: { id: "shop", tab: "wear" },
        },
      };
    case "events": {
      const events = need === 1 ? "event" : "events";
      return {
        icon: "trophy",
        short: `${need} ${events}`,
        unit: events,
        long: `Win ${need} special ${events}`,
        go: { label: "Race", icon: "flag", screen: { id: "races" } },
      };
    }
    case "visitors":
      return {
        icon: "heart",
        short: `${need} visitors`,
        unit: "visitors",
        long: `Race with ${need} visitors`,
        go: { label: "Home", icon: "home", screen: { id: "home" } },
      };
    case "gadgets":
      return {
        icon: "gadgets",
        short: `${need} gadgets`,
        unit: "gadgets",
        long: `Own ${need} gadgets`,
        go: { label: "Gadgets", icon: "gadgets", screen: { id: "gadgets" } },
      };
    case "streak":
      return {
        icon: "flame",
        short: `Streak of ${need}`,
        long: `Get a wild streak of ${need}`,
        go: { label: "Race", icon: "flag", screen: { id: "races" } },
      };
    case "festival": {
      const { name, when, token } = findFestival(festival ?? "winter");
      return {
        icon: "star",
        short: open ? "Here now!" : `${when[0]?.toUpperCase()}${when.slice(1)}`,
        unit: token.many,
        long: open
          ? `Win ${need} ${token.many} in the ${name}`
          : `Comes ${when}`,
        go: { label: name, icon: "star", screen: { id: "festival" } },
      };
    }
  }
}
