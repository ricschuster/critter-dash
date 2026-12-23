# 08 Load screen and Android app

Owner's request (2026-12-22): a load screen when the game starts, and an app to
install on three Android tablets and a phone. The app's technology is ADR 0005.

## Load screen

Rulings by the owner: it continues by itself, with no tap to play. After it the
game asks "Who is playing?" when the device has several players and goes straight
home when it has one. That is what `GameStore` already does; it stays.

- **Look:** sky, the rolling hills, the "Critter Dash" logo as on the players
  screen, the fox running on the spot above a rounded progress bar. No text to read
  but the logo. Works in portrait and landscape, clear of notches.
- **There from the first paint.** Its markup and styles are in `index.html`, outside
  `#ui`, so it shows before any script has loaded. The fox is a strip of pictures of
  our own model, drawn by `npm run icons` and committed. It moves by `transform`
  only, so it keeps running while scripts are busy.
- **Honest progress.** The bar follows real steps: game code loaded, critter faces
  drawn (one per frame, so later screens need not draw them), first screen ready
  (at home: its 3D scene has been drawn). It never goes backwards.
- **Time:** at least 1.5 s from the first paint, so that it does not flash by; at
  most 8 s, then it opens the game whatever is still missing. `?speed=<n>` divides
  the 1.5 s.
- **End:** a short fade; then it is removed from the page. Taps do not reach the game
  below before that, and `__critterDash.ready` turns true only then.
- **Once per start.** Not between screens, not after a lost 3D context.
- **Skipped** for the test page and for `?train=`.
- **Calm effects:** the fox stands still and the end is a plain cut.
- **Errors:** the "could not start" card shows above it, never behind it.

**Built.** Markup and styles are `#loading` in `index.html`; progress and the end
are `src/app/loading.ts`, which imports none of the game. `#ui` is `inert` in the
page until then, and `expose()` holds `__critterDash` back entirely, so scripts
that wait for a screen need no change. Home reports ready from the first frame of
its 3D scene (or when there is no 3D), other screens when they mount. The fox is
`public/fox-run.webp`, eight frames; `index.html` steps through that number. The
fox also stands still under reduced motion when calm was switched off by hand.
The sky at the top is `#2f9bf0`, the foot `#d6f3ff`.

## Android app

- The same game as in the browser, from the same build. Name "Critter Dash", id
  `app.critterdash.game` (it must never change: a new id is a new app without the
  old saves).
- Turns freely between portrait and landscape, as the game supports both.
- Full screen, drawing under the camera cutout, with buttons kept clear of it. A
  swipe from the edge shows the system bars. The screen stays on while playing.
- The phone's back button moves one screen back, as in the browser; on the first
  screen it puts the app in the background.
- Sounds stop when the app goes to the background.
- The system's own start picture is our icon on the load screen's sky blue, so one
  runs into the other.
- **Save copy** works in the app: "Download" opens the share sheet with the save
  file, since the app's web view cannot download. "Load a file" works as it is. This
  is also how players move from the browser to the app: saves do not move by
  themselves.
- No service worker and no "New version" button in the app: a new version arrives by
  installing it over the old one, which keeps the saves. Uninstalling deletes them.
- Android's cloud backup is off, because the settings promise that no data leaves
  the device.
- `npm run android:apk` builds, `npm run android:install` puts it on every connected
  device and starts it. Steps for the owner: `docs/android.md`.

**Built.** `android/` is the Capacitor 8 project; `MainActivity` handles full
screen, cutout and back (Capacitor alone would close the app). Capacitor's own
inset handling stays on, as it shrinks the page above the keyboard. `src/app/native.ts`
is the one module that knows of the app. The version code comes from the version
(0.9.0-beta.2 is 90002). Rotation follows the device's rotation lock. Back asks the game (`followAppBack`), not the WebView's
history. No internet permission, and the system's font size is not applied.

## Checks on the devices (owner, when the cable is there)

- One race with frame rate shown on the slowest tablet (ADR 0003).
- Typing a critter's name: the keyboard must not cover the field.
- Back button, turning the device, sounds, and the save after a reinstall.
