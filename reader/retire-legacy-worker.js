"use strict";

// Replaces the worker at the old script URL so a cached reader can leave /signals.
self.addEventListener("install", (event) => event.waitUntil(self.skipWaiting()));

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const scope = new URL(self.registration.scope);
    const canonical = "https://secondrealm.art";
    const isStandalone = scope.origin !== canonical;
    const scopePaths = isStandalone ? ["/", "/signals", "/signals/"] : ["/signals", "/signals/"];
    const paths = new Set(["/signals", "/signals/", "/signals/index.html"]);
    if (isStandalone && scope.pathname === "/") {
      paths.add("/");
      paths.add("/index.html");
    }
    const prefixes = ["secondrealm-signals", "secondrealm-22"].flatMap((name) =>
      scopePaths.map((path) => `${name}:${path}:`));
    const names = await caches.keys();
    await Promise.allSettled(names.filter((name) => prefixes.some((prefix) => name.startsWith(prefix)))
      .map((name) => caches.delete(name)));

    const clients = await self.clients.matchAll({ type: "window" });
    await self.registration.unregister();
    await Promise.allSettled(clients.map((client) => {
      const url = new URL(client.url);
      if (url.origin !== scope.origin || !paths.has(url.pathname)) return;
      const destination = new URL("/22", canonical);
      destination.search = url.search;
      destination.hash = url.hash;
      return client.navigate(destination.href);
    }));
  })());
});
