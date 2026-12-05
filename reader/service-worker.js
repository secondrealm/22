"use strict";

// The build injects this edition's cache revision and exact static file list.
const revision = "__SIGNALS_REVISION__";
const files = /* SIGNALS_ASSET_LIST */ [];
const scope = new URL(self.registration.scope);
const prefix = `secondrealm-signals:${scope.pathname}:`;
const cacheName = prefix + revision;
const assets = new Set(files.map((path) => new URL(path, scope).href));
const home = new URL("index.html", scope).href;
const entryPoints = new Set([scope.pathname, home.slice(scope.origin.length)]);

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll([...assets].map((url) => new Request(url, { cache: "reload" })));
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((name) => name.startsWith(prefix) && name !== cacheName)
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("message", (event) => {
  if (event.data === "ACTIVATE_UPDATE") event.waitUntil(self.skipWaiting());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== scope.origin) return;
  const entry = request.mode === "navigate" && entryPoints.has(url.pathname);
  const key = entry ? home : url.href;
  if (!assets.has(key)) return;

  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return (await cache.match(key)) ?? fetch(request);
  })());
});
