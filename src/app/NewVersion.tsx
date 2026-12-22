import { Button } from "../ui/kit";
import { useNewVersion } from "./offline";

/** Only on the home and players screens, so never in the middle of a race. */
export function NewVersion() {
  const start = useNewVersion();
  if (!start) return null;
  return (
    <Button tone="yellow" icon="retry" class="cd-new-version" onClick={start}>
      New version
    </Button>
  );
}
