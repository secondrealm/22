# 22 Signals

*A manifesto (sorta)* by Second Realm. First Edition, 2026.

A collection of principles, observations, and ideas presented as a 26-page digital artist’s book. The copyrighted publication is delivered through an open-source reading application. The [first-edition PDF](publication/22%20Signals.pdf) is included.

Planned production URL

[secondrealm.art/signals](https://secondrealm.art/signals)

## Read locally

Open `index.html` in a modern browser. The files work directly without a build or installation. To preview over HTTP, run this from the repository root and open [localhost:8000](http://127.0.0.1:8000).

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Swipe horizontally, use Previous and Next, or press the left and right arrow keys. Home and End jump to the covers. Longer pages scroll vertically.

## Repository layout

| Path | Contents |
| --- | --- |
| `index.html` | All 26 pages in reading order, with separately identified reader controls |
| `reader/` | Navigation, scroll behavior, and functional styles |
| `publication/` | Creative styles and the original first-edition PDF |
| `assets/fonts/` | BlockText, AlphaRealm Handrawn, and their original OFL notice |

## Licensing

- Designated reader code uses the [MIT License](LICENSE-MIT.txt).
- The publication is [© 2026 Second Realm. All rights reserved](COPYRIGHT.md), with personal, noncommercial use permitted under the stated terms.
- The typefaces retain the [SIL Open Font License, Version 1.1](assets/fonts/OFL.txt). [Official font repository](https://github.com/secondrealm/fonts).

[Licensing scope by file](LICENSE.md)
