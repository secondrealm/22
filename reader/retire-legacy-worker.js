"use strict";

// Replaces the worker at the old script URL so a cached reader can leave /signals.
self.addEventListener("install", (event) => event.waitUntil(self.skipWaiting()));

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const { origin } = new URL(self.registration.scope);
    const paths = new Set(["/signals", "/signals/", "/signals/index.html"]);
    const prefixes = ["secondrealm-signals", "secondrealm-22"].flatMap((name) =>
      [`${name}:/signals:`, `${name}:/signals/:`]);
    const names = await caches.keys();
    await Promise.allSettled(names.filter((name) => prefixes.some((prefix) => name.startsWith(prefix)))
      .map((name) => caches.delete(name)));

    const clients = await self.clients.matchAll({ type: "window" });
    await self.registration.unregister();
    await Promise.allSettled(clients.map((client) => {
      const url = new URL(client.url);
      if (url.origin !== origin || !paths.has(url.pathname)) return;
      url.pathname = "/22";
      return client.navigate(url.href);
    }));
  })());
});
