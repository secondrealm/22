# Stage 1 verification

## Reader

- Navigated all 26 pages in Chromium using the Previous and Next controls and verified both boundary states.
- Verified Left, Right, Home, and End, plus horizontal page snapping and vertical scrolling within long pages.
- Checked all page bounds at 1440×930, 1280×760, 820×1180, 390×844, and 844×390. No title crossed the page width or overlapped body text, and the controls stayed within the viewport.
- Verified all 26 Contents entries, the active location, semantic ART superscript, Escape dismissal, focus return, and focus on the selected page.
- Verified that a visit without a fragment restores the saved page and that an explicit fragment takes precedence.
- Checked the edition information, sharing fallback and copy announcement, and the original PDF download. The downloaded file matched the repository PDF byte for byte.

## Offline and installation

- Verified install metadata and all icon files at both build mounts. The manifest uses standalone display and relative start, scope and ID.
- In Chromium, verified that the subpath worker reported offline readiness, reloaded the reader with the origin stopped, navigated to a different page, and downloaded a byte-identical PDF offline.
- Verified that a changed build became available to a tab on an older version, that the update action promoted it, and that the reader returned to the same page after the reload.
- Physical iOS and Android devices, home-screen installation and standalone OS launch were unavailable for verification. Horizontal scrolling was exercised in a browser, not with a physical touchscreen. Native system share delivery was not exercised. The installation panel includes platform guidance.

## Accessibility, performance and security

- Checked keyboard navigation and focus placement, native dialog semantics, accessible control names, the current Contents marker, and announcement of page changes and copy results. The reader respects the reduced-motion media query.
- Chromium’s accessibility tree exposes the book headings, live status, and active page. A physical screen reader and a full text-contrast audit of the authored artwork were outside this test environment.
- The core HTML, CSS, JavaScript and two fonts total under 90 kB before transfer compression. The original PDF is 2.57 MB and accounts for most offline bytes. These are asset sizes, not device-specific performance scores.
- No package manifest, installed dependencies, authentication, or analytics are needed. The static deploy uses a same-origin script policy, disallows embedding and plugins, and serves an allowlisted build output. The service worker handles only its own entry points and asset URLs.
