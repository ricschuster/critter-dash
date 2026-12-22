/*
 * The game's service worker (ADR 0004). The build puts the list of built files
 * and a hash of their contents in place of the two markers below.
 */
const PREFIX = "critter-dash-";
const CACHE = `${PREFIX}__HASH__`;
const FILES = __FILES__;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      // Past the browser's own cache: a new version must be really new.
      .then((cache) =>
        cache.addAll(FILES.map((f) => new Request(f, { cache: "reload" }))),
      ),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith(PREFIX) && k !== CACHE)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

/** The page asks for this when the player taps "New version". */
self.addEventListener("message", (event) => {
  if (event.data === "take-over") self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const scope = self.registration.scope;
  if (request.method !== "GET" || !request.url.startsWith(scope)) return;
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      // Queries such as ?fps are for the page, not for picking the file.
      const how = { ignoreSearch: true, ignoreVary: true };
      const hit =
        (await cache.match(request, how)) ??
        (request.mode === "navigate"
          ? await cache.match("index.html", how)
          : undefined);
      return hit ?? fetch(request);
    }),
  );
});
