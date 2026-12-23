// Install the app on every device adb can see (USB or wireless) and start it.
// With a serial (`npm run android:install -- emulator-5554`) only that device is
// touched. It never uninstalls: that would delete the saves. Serial numbers are
// used to tell devices apart and are not printed.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { adb, apk, appId, env } from "./env.mjs";

if (!existsSync(apk)) {
  console.error("No APK yet. Run: npm run android:apk");
  process.exit(1);
}
const run = (args, timeout = 15000) =>
  execFileSync(adb, args, {
    env,
    timeout,
    stdio: ["ignore", "pipe", "pipe"],
  }).toString();

/** The one device to install on; all of them when left out. */
const only = process.argv[2];
const bySerial = new Map();
let failed = 0;

if (only) {
  // Nothing is sent to any other device: no discovery, no list.
  try {
    run(["-s", only, "get-state"]);
    bySerial.set(only, only);
  } catch {
    console.error(`No device ${only} is ready. See docs/android.md.`);
    process.exit(1);
  }
} else {
  everyDevice();
}

function everyDevice() {
  // Reconnect paired wireless devices. Their address changes, so ask mDNS.
  try {
    for (const line of run(["mdns", "services"]).split("\n")) {
      const found = line.match(/_adb-tls-connect\._tcp\s+(\S+:\d+)/);
      if (!found) continue;
      try {
        run(["connect", found[1]]);
      } catch {
        // A stale record: the device is off or has moved.
      }
    }
  } catch {
    console.warn("mDNS discovery failed; using devices adb already has.");
  }

  // One entry per device: its USB, address and mDNS-name entries share a serial
  // number. USB is preferred, then the address.
  const rank = (id) => (id.includes(":") ? 1 : id.startsWith("adb-") ? 2 : 0);
  for (const line of run(["devices"]).split("\n").slice(1)) {
    const [id, state] = line.trim().split(/\t/);
    if (!state) continue;
    if (state !== "device") {
      console.error(
        state === "unauthorized"
          ? 'One device is waiting: unlock it and accept "Allow USB debugging".'
          : `One device is ${state}: plug it in again.`,
      );
      failed++;
      continue;
    }
    try {
      const serial = run(["-s", id, "shell", "getprop", "ro.serialno"]).trim();
      const have = bySerial.get(serial);
      if (!have || rank(id) < rank(have)) bySerial.set(serial, id);
    } catch {
      console.error("One device did not answer.");
      failed++;
    }
  }
}

/** Why adb refused, in the owner's words. */
function explain(output) {
  if (output.includes("INSTALL_FAILED_UPDATE_INCOMPATIBLE"))
    return "The app there was built with another signing key. Nothing was changed. Uninstalling it would delete its saves: share a save copy from it first (docs/android.md).";
  if (output.includes("INSTALL_FAILED_VERSION_DOWNGRADE"))
    return "The device has a newer version. Nothing was changed. Do not uninstall it, that would delete its saves; build the newer version.";
  return output.trim();
}

let number = 0;
for (const id of bySerial.values()) {
  let name = `device ${++number}`;
  try {
    const model = run([
      "-s",
      id,
      "shell",
      "getprop",
      "ro.product.model",
    ]).trim();
    name += ` (${model})`;
    console.log(`Installing on ${name}`);
    // --user 0: a phone may have a second profile that adb may not touch.
    const result = run(["-s", id, "install", "-r", "--user", "0", apk], 300000);
    if (result.includes("Failure")) throw new Error(result);
    run([
      "-s",
      id,
      "shell",
      "am",
      "start",
      "--user",
      "0",
      "-n",
      `${appId}/.MainActivity`,
    ]);
    console.log("  installed and started");
  } catch (error) {
    const output =
      `${error.stdout ?? ""}${error.stderr ?? ""}` || error.message;
    console.error(`  failed on ${name}: ${explain(output)}`);
    failed++;
  }
}
if (number === 0 && failed === 0) {
  console.error("No device found. See docs/android.md to connect one.");
  process.exit(1);
}
if (failed > 0) process.exit(1);
