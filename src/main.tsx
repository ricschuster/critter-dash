import { registerOffline } from "./app/offline";
import { wantsTestPage } from "./app/options";
import { followCalm } from "./view/calm";

followCalm();
// The dev server is always fresh and needs no worker.
if (import.meta.env.PROD) registerOffline();

if (wantsTestPage(new URLSearchParams(location.search)))
  void import("./app/testRace");
else void import("./app/start");
