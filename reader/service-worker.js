"use strict";

// The build injects this edition's cache revision and exact static file list.
const revision = "__PUBLICATION_REVISION__";
const files = /* PUBLICATION_ASSET_LIST */ [];
const siteMount = /* PUBLICATION_CANONICAL_MOUNT */ false;
const scope = new URL(self.registration.scope);
const directory = new URL("./", self.location.href);
const prefix = `secondrealm-22:${scope.pathname}:`;
const cacheName = prefix + revision;
const indexPage = new URL("index.html", directory);
const home = siteMount ? scope.href : indexPage.href;
const assets = new Set([home, ...files.map((path) => new URL(path, directory).href)]);
const entryPoints = new Set([scope.pathname, directory.pathname, indexPage.pathname]);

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
  if (siteMount && entry && url.pathname !== scope.pathname) {
    const canonical = new URL(home);
    canonical.search = url.search;
    event.respondWith(Response.redirect(canonical, 308));
    return;
  }
  const key = entry ? home : url.href;
  if (!assets.has(key)) return;

  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return (await cache.match(key)) ?? fetch(request);
  })());
});
