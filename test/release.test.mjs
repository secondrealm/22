import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url));
const text = (file) => read(file).toString();
const site = "https://secondrealm.art";
const pdf = "publication/22.pdf";

test("standalone and canonical builds preserve the publication and use distinct metadata", () => {
  const workingBook = text("index.html").match(/<main aria-label=.*?<\/main>/s)[0];
  for (const path of ["dist/index.html"]) {
    const html = text(path);
    assert.match(html, /name="robots" content="noindex, nofollow"/);
    assert.equal(html.match(/<main aria-label=.*?<\/main>/s)[0], workingBook);
  }

  const canonical = text("dist/_canonical/22/index.html");
  assert.match(canonical, /name="robots" content="index, follow"/);
  assert.match(canonical, /rel="canonical" href="https:\/\/secondrealm\.art\/22"/);
  assert.match(canonical, /src="\/22\/reader\/book.js"/);
  assert.equal((canonical.match(/<article class="page"/g) ?? []).length, 26);
  assert.match(canonical, /id="download-edition" href="https:\/\/cdn\.srlm\.net\/site\/22\/22\.pdf" data-offline-href="\/22\/publication\/22\.pdf"/);
  assert.notDeepEqual(read(pdf), read("publication/archive/22.pdf"));
  for (const output of [`dist/${pdf}`, `dist/22/${pdf}`]) {
    assert.deepEqual(read(output), read(pdf));
  }
});

test("the canonical PWA starts at the slashless publication and references deployed icons", () => {
  const manifest = JSON.parse(text("dist/_canonical/22/manifest.webmanifest"));
  assert.deepEqual([manifest.id, manifest.start_url, manifest.scope], ["/22", "/22", "/22"]);
  assert.equal(manifest.display, "standalone");
  for (const icon of manifest.icons) assert.ok(read("dist" + icon.src).length > 0);
});

function mountWorker({ failInstall = false } = {}) {
  const handlers = new Map();
  const state = { cached: [], removed: [], claimed: false, promoted: false };
  const cache = {
    addAll: async (requests) => {
      if (failInstall) throw Error("cache interrupted");
      state.cached = requests.map(({ url }) => url);
    },
    match: async (key) => state.cached.includes(key) ? new Response(key) : undefined,
  };
  const worker = {
    location: new URL(site + "/22/sw.js"),
    registration: { scope: site + "/22" },
    addEventListener: (event, handler) => handlers.set(event, handler),
    clients: { claim: async () => { state.claimed = true; } },
    skipWaiting: async () => { state.promoted = true; },
  };
  runInNewContext(text("dist/_canonical/22/sw.js"), {
    self: worker, URL, Request, Response,
    caches: {
      open: async (cacheName) => { state.active = cacheName; return cache; },
      keys: async () => ["secondrealm-22:/22:old", "secondrealm-22:/:other", "site-cache", state.active],
      delete: async (key) => state.removed.push(key),
    },
    fetch: async () => { throw Error("offline"); },
  });

  function dispatch(name, properties = {}) {
    let result;
    handlers.get(name)({
      ...properties,
      waitUntil: (value) => { result = value; },
      respondWith: (value) => { result = value; },
    });
    return result;
  }
  return { dispatch, state };
}

test("the worker prepares offline reading and excludes unrelated URLs", async () => {
  const { dispatch, state } = mountWorker();
  await dispatch("install");
  assert.ok(state.cached.includes(site + "/22"));
  assert.ok(state.cached.includes(site + "/22/publication/22.pdf"));
  assert.ok(state.cached.every((url) => url === site + "/22" || url.startsWith(site + "/22/")));

  const navigate = (url) => dispatch("fetch", { request: { method: "GET", mode: "navigate", url: new URL(url, site).href } });
  const page = await navigate("/22?offline=1");
  assert.equal(await page.text(), site + "/22");
  const redirect = await navigate("/22/?keep=1");
  assert.equal(redirect.status, 308);
  assert.equal(redirect.headers.get("location"), site + "/22?keep=1");
  for (const route of ["/", "/22-other", "/22/unrelated", "/tools/type", "/collector", "https://example.com/22"]) {
    assert.equal(navigate(route), undefined, route);
  }

  await dispatch("activate");
  assert.equal(state.claimed, true);
  assert.deepEqual(state.removed, ["secondrealm-22:/22:old"]);
  await dispatch("message", { data: "ACTIVATE_UPDATE" });
  assert.equal(state.promoted, true);
});

test("the worker does not activate an interrupted installation", async () => {
  const { dispatch, state } = mountWorker({ failInstall: true });
  await assert.rejects(dispatch("install"), /cache interrupted/);
  assert.equal(state.claimed, false);
  assert.deepEqual(state.removed, []);
});

test("the retired worker moves old readers and deletes only publication caches", async () => {
  const events = new Map();
  const removed = [];
  const followed = [];
  const state = { skipped: false, unregistered: false };
  runInNewContext(text("dist/_canonical/retire-legacy-worker.js"), {
    URL,
    self: {
      registration: {
        scope: site + "/signals",
        unregister: async () => { state.unregistered = true; },
      },
      skipWaiting: async () => { state.skipped = true; },
      addEventListener: (name, handler) => events.set(name, handler),
      clients: {
        matchAll: async () => ["/signals?from=app#signal-04", "/signals-other", "/tools/type"]
          .map((path) => ({ url: site + path, navigate: async (url) => followed.push(url) })),
      },
    },
    caches: {
      keys: async () => ["secondrealm-signals:/signals:old", "secondrealm-22:/signals:transition",
        "secondrealm-22:/22:current", "other-application"],
      delete: async (name) => removed.push(name),
    },
  });
  const run = (name) => new Promise((resolve) => events.get(name)({ waitUntil: resolve }));
  await run("install");
  await run("activate");
  assert.deepEqual(state, { skipped: true, unregistered: true });
  assert.deepEqual(removed, ["secondrealm-signals:/signals:old", "secondrealm-22:/signals:transition"]);
  assert.deepEqual(followed, [site + "/22?from=app#signal-04"]);
});

test("the current title and copyright page use the new identity", () => {
  const html = text("dist/_canonical/22/index.html");
  assert.match(html, /<title>22 — a manifesto \(sorta\) by Second Realm<\/title>/);
  assert.match(html, /id="copyright".*?Copyright © 2026 <a href="https:\/\/secondrealm\.art\/">Second Realm<\/a>\. All rights reserved\./s);
  assert.match(html, /id="menu-about".*?<a href="https:\/\/secondrealm\.art\/">Second Realm<\/a>, 2026/s);
  assert.match(html, /https:\/\/github\.com\/secondrealm\/22"/);
  assert.doesNotMatch(html, /1999\.37signals\.com|<span>SIGNALS<\/span>/);
  assert.deepEqual([...html.matchAll(/id="entry-(\d{2})"/g)].map((m) => m[1]),
    Array.from({ length: 22 }, (_, i) => String(i + 1).padStart(2, "0")));
});
