import type { ComponentType } from "preact";
import { Card, Icon, type IconName, TopBar } from "../../ui/kit";
import type { ScreenId } from "../screen";
import type { ScreenProps } from "./index";

/** A stand-in with a working back button, until the real screen is built. */
export function placeholder<K extends ScreenId>(
  title: string,
  icon: IconName,
): ComponentType<ScreenProps<K>> {
  return ({ store, profile }) => (
    <div class="cd-screen">
      <TopBar
        title={title}
        coins={profile.coins}
        onBack={() => store.go({ id: "home" })}
      />
      <div class="cd-middle">
        <Card class="cd-soon">
          <Icon name={icon} size={88} />
          <b>Coming soon</b>
        </Card>
      </div>
    </div>
  );
}
