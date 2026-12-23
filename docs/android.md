# The Android app

The same game as in the browser, packed into an app (ADR 0005). It plays without
a network and keeps its saves on the device. It does not ask for the internet
permission, so it cannot send or fetch anything.

The browser version is at <https://ricschuster.github.io/critter-dash/>. It and the
app keep separate saves.

## Once on each phone or tablet

1. Settings, About phone (or About tablet): tap "Build number" seven times. On
   some devices it is under "Software information".
2. Settings, Developer options (often under System): turn on "USB debugging".

## Connect and install

1. Plug the device in with a data cable and unlock it.
2. Accept "Allow USB debugging?" on the device; tick "Always allow".
3. On this computer, in the project folder:

```bash
npm run android:apk
npm run android:install
```

The app is installed on every connected device and starts. Several devices can
be connected at once. To touch one device only, for example an emulator while a
tablet with saves is plugged in, give its serial (as `adb devices` shows it):

```bash
npm run android:install -- emulator-5554
```

Without a cable (Android 11 and later): in Developer options open "Wireless
debugging", "Pair device with pairing code", then once:

```bash
~/Android/Sdk/platform-tools/adb pair <ip>:<pairing port>
```

After that `npm run android:install` finds the device on the same Wi-Fi while
Wireless debugging is on. If it does not, use
`~/Android/Sdk/platform-tools/adb connect <ip>:<port>` with the port shown on the
Wireless debugging page.

## Updating

Run the same two commands. The new version installs over the old one and the
saves stay.

## Moving a save from the browser to the app

Saves do not move by themselves.

1. In the browser: Settings, "Download".
2. Copy the file to the device if it is not there already.
3. In the app: Settings, "Load a file", pick the file, "Replace".

In the app, the same button is called "Share" and sends the save file wherever
you choose, for example to Drive.

## What deletes saves

- Uninstalling the app, or "Clear storage" (or "Clear data") in its settings.
- A factory reset.
- "Load a file" replaces all players on the device.

Android's backup is off for this app. If an install says the signing key
differs (an app built on another computer), share a save copy from the app first;
only then uninstall it yourself. The install command never uninstalls.

## Measuring the start

The page sets the performance mark `critter-dash-ready` when the load screen ends
and taps reach the game.

## Tools needed on the computer

JDK 21 in `~/Android/jdk-21` and the Android SDK (platform 36, build tools) in
`~/Android/Sdk`. Set `JAVA_HOME` or `ANDROID_HOME` for other places. After a
change of the fox or the icons, `npm run icons` redraws them.
