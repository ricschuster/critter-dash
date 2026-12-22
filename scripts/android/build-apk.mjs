// Build the web game, copy it into the Android project and build the app.
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { apk, env, sdk } from "./env.mjs";

const run = (cmd, args, cwd) =>
  execFileSync(cmd, args, { stdio: "inherit", env, cwd });

run("npm", ["run", "build"]);
run("npx", ["cap", "sync", "android"]);
writeFileSync("android/local.properties", `sdk.dir=${sdk}\n`);
run("./gradlew", ["assembleDebug"], "android");
console.log(`\nAPK: ${apk}`);
