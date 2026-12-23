/** The words, the picture and the way to a friend not won yet. */
import { CUPS } from "../core/cups";
import type { FriendGoal } from "../core/friends";
import type { IconName } from "../ui/kit/icons";
import type { Screen } from "./screen";

export interface FriendWords {
  icon: IconName;
  /** On the small card. */
  short: string;
  /** In the window: what to do. */
  long: string;
  /** Where to do it, and the button that leads there. */
  go: { label: string; icon: IconName; screen: Screen };
}

export function friendWords({ source, cup, need }: FriendGoal): FriendWords {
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
        long: `Win ${need} gold medals on Skill Trails`,
        go: { label: "Skill Trails", icon: "flag", screen: { id: "trails" } },
      };
    case "relay":
      return {
        icon: "medal",
        short: `${need} relay golds`,
        long: `Win ${need} gold medals in the Relay`,
        go: { label: "Relay", icon: "flag", screen: { id: "relays" } },
      };
    case "stickers":
      return {
        icon: "album",
        short: `${need} stickers`,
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
        long: `Win ${need} stars in the Star Cups`,
        go: {
          label: "Star Cups",
          icon: "star",
          screen: { id: "cups", star: true },
        },
      };
  }
}
