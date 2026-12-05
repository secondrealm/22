# 22 architecture

## Source and output

- `index.html` holds the 26 selectable pages, including 22 entries.
- `publication/` holds creative styles, archival PDF, social card, and icons.
- `assets/fonts/` holds the original typefaces and OFL notice.
- `reader/` holds the reader, menu, installation flow, and offline code.
- `scripts/build.mjs` builds the standalone preview at `dist/`, the website assets at `dist/22/`, and the website shell, manifest, and worker at `dist/_canonical/22/`.

There are no runtime packages, API endpoints, accounts, or analytics. Entries have stable `#entry-NN` IDs. The reader accepts old `#signal-NN` links and the old `#back-cover` link, then normalizes them. A stored current-page ID takes priority over legacy storage, and an explicit link takes priority over either saved value.

## Local development and maintenance

Use Node.js 20+ and a static HTTP server. There are no packages to install.

```sh
node scripts/build.mjs
node --test
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [the local reader](http://127.0.0.1:8000/). Opening the source `index.html` directly also supports reading. Installation and service workers require the built version on HTTPS or localhost.

Edit the publication’s semantic pages in `index.html` and its creative styles in `publication/book.css`. Keep entry IDs stable to preserve links and saved reading positions.

## Reading and installation

Swipe horizontally, use Previous and Next, or press Left and Right. Home and End jump to the first and last pages. The menu gives direct access to all 26 pages, the PDF, installation, sharing, and edition information.

Choose **Install on device** for platform-specific options. Once the initial cache completes, the publication and PDF can be read offline. The same panel reports when offline reading is ready and when an update is available.

## Stage 1 — dedicated deployment

The existing Git repository and its dedicated Vercel project are named `22`. They retain the original history and releases. The Git-linked [Vercel project](https://vercel.com/secondrealms-projects/22) uses the repository root and the Other framework preset. It runs `node scripts/build.mjs` and serves `dist/`. The standalone preview and canonical reader share the same source. Use `PUBLICATION_PREVIEW_URL` to override the standalone preview share URL. The public Vercel entry redirects to the canonical website. The existing `signals-eight-liart.vercel.app` hostname is retained as the website rewrite origin. The reserved website output is excluded from crawling and its HTML has a noindex response header unless requested through the website's configured rewrite.

Each edition has a cache revision derived from its HTML and assets. The service worker uses the `secondrealm-22` namespace. It precaches the publication and archival PDF, and handles only the exact publication routes and assets. An incomplete cache prevents activation of an update. Readers may apply a waiting update from **Install on device**. iOS Safari installs via **Share → Add to Home Screen**.

## Stage 2 — website routing

The website serves the reader at `https://secondrealm.art/22` and permanently redirects the old entry and asset URLs. The website rewrites its manifest and worker to the build's canonical variants. The manifest ID, start URL, and worker scope resolve to the slashless `/22`; the worker passes unrelated URL paths through. The old worker script stays available so already-cached clients can unregister, remove only their obsolete publication caches, and navigate to the current URL. Existing installed copies may need to be re-added because the installation identifier changed.

## Archival PDF

The included file and the v1.0.0 release asset retain the original title, cover, metadata, and credits. To issue a PDF with the current identity, produce a separate artifact from the updated artwork. Re-render the cover, mastheads, about and copyright pages and URL imprints. Update the PDF title, bookmarks and applicable link destinations, then verify all 26 pages and annotations. Keep the existing archival file and release asset intact.
