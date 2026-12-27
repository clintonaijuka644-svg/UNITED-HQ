
const CACHE_NAME = "united-hq-v1";

const APP_FILES = [
  "/UNITED-HQ/",
  "/UNITED-HQ/index.html",
  "/UNITED-HQ/manifest.json",
  "/UNITED-HQ/icon-192.png",
  "/UNITED-HQ/icon-512.png"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache =>
      cache.addAll(APP_FILES)
    )
  );

  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      )
    )
  );

  self.clients.claim();
});

self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);

  if (
    event.request.method !== "GET" ||
    url.origin !== self.location.origin
  ) return;

  event.respondWith(
    fetch(event.request).catch(() =>
      caches.match(event.request)
    )
  );
});
self.addEventListener("push", event => {
  let data = {};

  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {
      title: "UNITED HQ",
      body: "You have a new notification."
    };
  }

  event.waitUntil(
    self.registration.showNotification(
      data.title || "UNITED HQ",
      {
        body: data.body || "You have a new update.",
        icon: "/UNITED-HQ/icon-192.png",
        badge: "/UNITED-HQ/icon-192.png",
        data: {
          url: data.url || "/UNITED-HQ/"
        }
      }
    )
  );
});

self.addEventListener("notificationclick", event => {
  event.notification.close();

  const target = new URL(
    event.notification.data.url,
    self.location.origin
  ).href;

  event.waitUntil(
    clients.matchAll({
      type: "window",
      includeUncontrolled: true
    }).then(windowClients => {
      for (const client of windowClients) {
        if (client.url.startsWith(self.location.origin)) {
          return client.navigate(target).then(() => client.focus());
        }
      }

      return clients.openWindow(target);
    })
  );
});
