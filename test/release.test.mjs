import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url));
const text = (file) => read(file).toString();
const site = "https://secondrealm.art";
const archive = "publication/22 Signals.pdf";

test("standalone and canonical builds preserve the publication and use distinct metadata", () => {
  const workingBook = text("index.html").match(/<main aria-label=.*?<\/main>/s)[0];
  for (const path of ["dist/index.html", "dist/signals/index.html"]) {
    const html = text(path);
    assert.match(html, /name="robots" content="noindex, nofollow"/);
    assert.equal(html.match(/<main aria-label=.*?<\/main>/s)[0], workingBook);
  }

  const canonical = text("dist/_canonical/index.html");
  assert.match(canonical, /name="robots" content="index, follow"/);
  assert.match(canonical, /rel="canonical" href="https:\/\/secondrealm\.art\/signals"/);
  assert.match(canonical, /src="\/signals\/reader\/book.js"/);
  assert.equal((canonical.match(/<article class="page"/g) ?? []).length, 26);
  for (const output of [`dist/${archive}`, `dist/signals/${archive}`]) {
    assert.deepEqual(read(output), read(archive));
  }
});

test("the canonical PWA starts at the slashless publication and references deployed icons", () => {
  const manifest = JSON.parse(text("dist/_canonical/manifest.webmanifest"));
  assert.deepEqual([manifest.id, manifest.start_url, manifest.scope], ["/signals", "/signals", "/signals"]);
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
    location: new URL(site + "/signals/sw.js"),
    registration: { scope: site + "/signals" },
    addEventListener: (event, handler) => handlers.set(event, handler),
    clients: { claim: async () => { state.claimed = true; } },
    skipWaiting: async () => { state.promoted = true; },
  };
  runInNewContext(text("dist/_canonical/sw.js"), {
    self: worker, URL, Request, Response,
    caches: {
      open: async (cacheName) => { state.active = cacheName; return cache; },
      keys: async () => ["secondrealm-signals:/signals:old", "secondrealm-signals:/:other", "site-cache", state.active],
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
  assert.ok(state.cached.includes(site + "/signals"));
  assert.ok(state.cached.includes(site + "/signals/publication/22%20Signals.pdf"));
  assert.ok(state.cached.every((url) => url === site + "/signals" || url.startsWith(site + "/signals/")));

  const navigate = (url) => dispatch("fetch", { request: { method: "GET", mode: "navigate", url: new URL(url, site).href } });
  const page = await navigate("/signals?offline=1");
  assert.equal(await page.text(), site + "/signals");
  const redirect = await navigate("/signals/?keep=1");
  assert.equal(redirect.status, 308);
  assert.equal(redirect.headers.get("location"), site + "/signals?keep=1");
  for (const route of ["/", "/signals-other", "/signals/unrelated", "/tools/type", "/collector", "https://example.com/signals"]) {
    assert.equal(navigate(route), undefined, route);
  }

  await dispatch("activate");
  assert.equal(state.claimed, true);
  assert.deepEqual(state.removed, ["secondrealm-signals:/signals:old"]);
  await dispatch("message", { data: "ACTIVATE_UPDATE" });
  assert.equal(state.promoted, true);
});

test("the worker does not activate an interrupted installation", async () => {
  const { dispatch, state } = mountWorker({ failInstall: true });
  await assert.rejects(dispatch("install"), /cache interrupted/);
  assert.equal(state.claimed, false);
  assert.deepEqual(state.removed, []);
});
