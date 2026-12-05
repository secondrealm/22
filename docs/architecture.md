# Signals architecture

## Source and output

- `index.html` holds all 26 selectable pages in order. Its reader menus and status markup are identified separately from the book.
- `publication/` holds creative styles, the unchanged PDF, and the cover-derived social card and icons.
- `assets/fonts/` holds the two original WOFF2 fonts and OFL notice.
- `reader/` holds the reader, menu, installation flow, and service worker template.
- `scripts/build.mjs` emits a static site at `dist/` and a subpath mount under `dist/signals/`, and the canonical website entry in `dist/_canonical/` from the same source. Build output is ignored by Git.

There are no runtime packages, API endpoints, account features, or reader analytics. Direct fragment links use the authored article IDs. The reader stores the last page ID in local storage and can still read when storage is unavailable. Contents links set browser history entries. Sequential turns update the current entry.

## Service worker and updates

Each build derives a revision from the HTML and offline assets. The worker registers alongside the deployed HTML. Its scope is `/` on the dedicated standalone origin, `/signals/` on its standalone subpath, and `/signals` on the website. The latter keeps the canonical URL slashless. Because browsers match scopes by URL prefix, the worker separately allowlists the exact publication entry and asset URLs. It passes other requests through, including adjacent path names such as `/signals-other`. The worker handles only its exact entry points and asset URLs. Cache names include the scope and revision.

Installation precaches the complete edition, including the PDF. An incomplete cache keeps a new worker from activating. The active worker serves a consistent revision while a new worker prepares its cache. Open **Install on device** to apply an available update, or close all tabs controlled by the older worker so the browser can activate the newer one. The worker checks for updates during normal browser navigation and when the tab returns to view. Activation removes superseded caches for its own scope.

iOS Safari uses **Share → Add to Home Screen**. Other browsers can use their native dialog or browser menu when supported. Cached files remain subject to browser storage and eviction policies.

## Vercel and sharing

The standalone project `signals` follows the native Git integration used for TYPE and Repetition. Use the repository root, no install command, `node scripts/build.mjs` as build command, and `dist` as the output directory.

The standalone origin serves index-disabled HTML at its root and subpath. `SIGNALS_PUBLICATION_URL` can override the standalone sharing URL for a review build. Local builds fall back to the browser location. The separate canonical entry uses `https://secondrealm.art/signals` for its canonical tag, social metadata, and sharing. The origin excludes the reserved canonical output directory from crawling. Its HTML payload also returns `X-Robots-Tag: noindex` when fetched directly without the website rewrite marker.

## Website integration

The main site rewrites `/signals` to the standalone project's `/_canonical/index.html?signals_mount=canonical`. It rewrites the manifest and worker to their canonical variants and forwards other publication assets under the matching `/signals/` upstream path. Both redirects remain on the main domain. The main website sets `Service-Worker-Allowed: /signals` on the worker response and keeps preview hosts non-indexable. The manifest ID, start URL, and scope resolve to `https://secondrealm.art/signals`.

The website forwards the browser-visible path and lets the dedicated Git-linked project serve future publication updates independently. If the routing needs to be rolled back, restore the previous verified website deployment. The former Astro page remains in the website Git history.
