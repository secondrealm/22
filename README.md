# 22 Signals

*A manifesto (sorta)*

Second Realm, 2026 · First Edition

22 Signals: A manifesto (sorta). An interactive digital publication by Second Realm.

The HTML edition is maintained as a living digital publication. The [downloadable PDF](publication/22%20Signals.pdf) preserves the original first edition.

The planned canonical URL is [secondrealm.art/signals](https://secondrealm.art/signals). Stage 1 runs as a standalone Vercel deployment. The existing website page remains in service until the Stage 2 integration.

## Run locally

Use Node.js 20+ and a static HTTP server. There are no packages to install.

```sh
node scripts/build.mjs
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [the reader](http://127.0.0.1:8000/) or [the subpath preview](http://127.0.0.1:8000/signals/). Opening the source `index.html` directly is also supported for reading. Installation and service workers require the built version on HTTPS or localhost.

## Read and install

Swipe horizontally, use Previous and Next, or press Left and Right. Home and End jump to the covers. The menu gives direct access to all 26 pages, the PDF, installation, sharing, and edition information. The reader stores the most recent page locally and gives explicit page links priority.

Choose **Install on device** for your browser’s installation options. After the initial cache completes, the entire publication and PDF are available offline. The installation panel reports when offline reading is ready and when an updated edition is available.

## Maintain and deploy

Edit the publication’s semantic pages in `index.html`. Keep their IDs stable because they also serve as links and saved positions. Creative styling lives in `publication/book.css`. Preserve the original PDF as the fixed first edition.

The Git-linked Vercel project uses the repository root with the Other framework preset. It builds with `node scripts/build.mjs` and serves `dist/`. The build supports root and `/signals/` paths from the same source. See [architecture and deployment](docs/architecture.md) for metadata, offline updates, and Stage 2 requirements.

## Licensing

The designated reader code uses the [MIT License](LICENSE-MIT.txt). The [publication and its artwork](COPYRIGHT.md) are © 2026 Second Realm, all rights reserved, with personal, noncommercial use permitted under the stated terms. BlockText and AlphaRealm Handrawn retain the original [SIL OFL 1.1](assets/fonts/OFL.txt). [Licensing scope by file](LICENSE.md)
