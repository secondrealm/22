# Signals architecture

## Source and output

- `index.html` holds all 26 selectable pages in order. Its reader menus and status markup are identified separately from the book.
- `publication/` holds creative styles, the unchanged PDF, and the cover-derived social card and icons.
- `assets/fonts/` holds the two original WOFF2 fonts and OFL notice.
- `reader/` holds the reader, menu, installation flow, and service worker template.
- `scripts/build.mjs` emits a static site at `dist/` and a second mount under `dist/signals/` from the same source. Build output is ignored by Git.

There are no runtime packages, API endpoints, account features, or reader analytics. Direct fragment links use the authored article IDs. The reader stores the last page ID in local storage and can still read when storage is unavailable. Contents links set browser history entries. Sequential turns update the current entry.

## Service worker and updates

Each build derives a revision from the HTML and offline assets. The worker registers alongside the deployed HTML. Its scope is `/` on the dedicated standalone origin and `/signals/` on the subpath. The worker handles only its exact entry points and asset URLs. Cache names include the scope and revision.

Installation precaches the complete edition, including the PDF. An incomplete cache keeps a new worker from activating. The active worker serves a consistent revision while a new worker prepares its cache. Open **Install on device** to apply an available update, or close all tabs controlled by the older worker so the browser can activate the newer one. The worker checks for updates during normal browser navigation and when the tab returns to view. Activation removes superseded caches for its own scope.

iOS Safari uses **Share → Add to Home Screen**. Other browsers can use their native dialog or browser menu when supported. Cached files remain subject to browser storage and eviction policies.

## Vercel and sharing

The standalone project `signals` follows the native Git integration used for TYPE and Repetition. Use the repository root, no install command, `node scripts/build.mjs` as build command, and `dist` as the output directory.

Review builds default to `noindex, nofollow`, use the Vercel deployment URL for share and social metadata, and include the visual preview card. The PDF has a separate `noindex` response header. Set `SIGNALS_PUBLICATION_URL` to an HTTPS review URL to share using a specific host. With local builds the sharing link falls back to the URL opened in the browser. The approved canonical production value is `https://secondrealm.art/signals`.

## Stage 2 integration

On the main site, map `/signals` to `/signals/` and forward that prefix and all assets to the standalone app’s `/signals/` output using the original prefix. Preserve the manifest, worker JavaScript, and PDF content types. Keep worker registration under `/signals/` and verify its effective scope on the main origin. Ensure upstream caching revalidates the HTML and worker.

After the canonical route is approved, set `SIGNALS_PUBLICATION_URL=https://secondrealm.art/signals` and `SIGNALS_INDEXABLE=1` for the production build. Only the subpath edition becomes indexable. Check the final canonical/share URL, social image, PDF links, upgrades, and offline navigation on the production origin.
