import { wantsTestPage } from "./app/options";

if (wantsTestPage(new URLSearchParams(location.search)))
  void import("./app/testRace");
else void import("./app/start");
