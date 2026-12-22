import { skipLoading, startLoading } from "./app/loading";
import { registerOffline } from "./app/offline";
import { raceSpeed, trainingOptions, wantsTestPage } from "./app/options";
import { followCalm } from "./view/calm";

followCalm();
// The dev server is always fresh and needs no worker.
if (import.meta.env.PROD) registerOffline();

const params = new URLSearchParams(location.search);
const test = wantsTestPage(params);
// Review links go straight to what they show.
if (test || trainingOptions(params)) skipLoading();
else startLoading(raceSpeed(params));
if (test) void import("./app/testRace");
else void import("./app/start");
