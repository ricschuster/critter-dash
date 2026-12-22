/** Registers the service worker and offers a waiting new version. */
import { useEffect, useState } from "preact/hooks";

let waiting: ServiceWorker | null = null;
let asked = false;
const listeners = new Set<() => void>();

function offer(worker: ServiceWorker): void {
  waiting = worker;
  for (const listener of listeners) listener();
}

export function registerOffline(): void {
  const sw = navigator.serviceWorker;
  if (!sw) return;
  // Only after a tap: the first install takes over too, and must not reload.
  sw.addEventListener("controllerchange", () => {
    if (!asked) return;
    asked = false;
    location.reload();
  });
  sw.register("./sw.js")
    .then((registration) => {
      // Without a controller this is the first install, not a new version.
      const watch = (next: ServiceWorker | null) => {
        const check = () => {
          if (next?.state === "installed" && sw.controller) offer(next);
        };
        next?.addEventListener("statechange", check);
        check();
      };
      // One may be on its way, or waiting, before anyone listens.
      watch(registration.waiting);
      watch(registration.installing);
      registration.addEventListener("updatefound", () =>
        watch(registration.installing),
      );
      // The browser's own look for a new version is not to be counted on.
      const look = () => {
        if (registration.active) registration.update().catch(() => {});
      };
      look();
      // An installed game can stay open for days.
      document.addEventListener("visibilitychange", () => {
        if (!document.hidden) look();
      });
    })
    .catch(() => {
      // The game plays all the same, only not offline.
    });
}

function takeOver(): void {
  // Another window has let it start already: this one only has to load it.
  if (waiting?.state !== "installed") {
    location.reload();
    return;
  }
  asked = true;
  waiting.postMessage("take-over");
}

/** Starts the new version; null while there is none. */
export function useNewVersion(): (() => void) | null {
  const [ready, setReady] = useState(waiting !== null);
  useEffect(() => {
    const listener = () => setReady(true);
    listeners.add(listener);
    if (waiting) listener();
    return () => {
      listeners.delete(listener);
    };
  }, []);
  return ready ? takeOver : null;
}
