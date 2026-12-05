import { cpSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const output = join(root, "dist");
const coverImage = "publication/media/social-preview.jpg";
const previewURL = process.env.SIGNALS_PUBLICATION_URL;
const deploymentHost = process.env.VERCEL_URL;
const canonical = "https://secondrealm.art/signals";
const mount = new URL(canonical).pathname;
const assets = [
  "reader/book.js", "reader/menu.js", "reader/install.js", "reader/book.css",
  "publication/book.css", "publication/22 Signals.pdf", "manifest.webmanifest",
  ...readdirSync(join(root, "publication/media")).filter((name) => /\.(png|jpg)$/.test(name)).sort().map((name) => `publication/media/${name}`),
  ...readdirSync(join(root, "assets/fonts")).filter((name) => name === "OFL.txt" || name.endsWith(".woff2")).sort().map((name) => `assets/fonts/${name}`),
];

if (previewURL) {
  const url = new URL(previewURL);
  if (url.protocol !== "https:" || url.username || url.password || url.hash || url.search) {
    throw Error("SIGNALS_PUBLICATION_URL must be an HTTPS publication URL without credentials, a query, or a fragment.");
  }
}

const markup = readFileSync(join(root, "index.html"), "utf8");
const worker = readFileSync(join(root, "reader/service-worker.js"), "utf8");
const manifest = JSON.parse(readFileSync(join(root, "manifest.webmanifest"), "utf8"));
const digest = createHash("sha256").update(worker);
for (const file of assets) digest.update(file).update(readFileSync(join(root, file)));
const seed = digest.digest("hex");

function attribute(value) {
  return value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
}

function render(address, siteMount = false) {
  const metadata = [`<meta name="signals-service-worker" content="${siteMount ? mount + "/sw.js" : "./sw.js"}">`];
  if (siteMount) metadata.push(`<meta name="signals-worker-scope" content="${mount}">`);

  if (address) {
    const image = new URL(coverImage, `${address.replace(/\/$/, "")}/`).href;
    const values = [
      ["name", "signals-share-url", address],
      ["property", "og:url", address],
      ["property", "og:image", image],
      ["property", "og:image:alt", "22 Signals cover with turquoise 22 on deep teal"],
      ["name", "twitter:image", image],
      ["name", "twitter:image:alt", "22 Signals cover with turquoise 22 on deep teal"],
    ];
    metadata.push(`<link rel="canonical" href="${attribute(address)}">`);
    metadata.push(...values.map(([key, name, value]) =>
      `<meta ${key}="${name}" content="${attribute(value)}">`));
  }
  const html = markup.replace("<!-- Deployment metadata -->", metadata.join("\n  "));
  if (!siteMount) return html;
  return html.replace('content="noindex, nofollow"', 'content="index, follow"')
    .replace(/(href|src)="((?:manifest\.webmanifest|reader\/|publication\/)[^"]*)"/g, `$1="${mount}/$2"`);
}

function writeEdition(directory, html, { siteMount = false } = {}) {
  const revision = createHash("sha256").update(seed).update(html).digest("hex").slice(0, 16);
  mkdirSync(directory, { recursive: true });
  writeFileSync(join(directory, "index.html"), html);
  writeFileSync(join(directory, "sw.js"), worker.replace("__SIGNALS_REVISION__", revision)
    .replace("/* SIGNALS_ASSET_LIST */ []", JSON.stringify(assets.map(encodeURI)))
    .replace("/* SIGNALS_CANONICAL_MOUNT */ false", String(siteMount)));
  return revision;
}

for (const path of ["/", "/signals/"]) {
  const directory = path === "/" ? output : join(output, "signals");
  const address = previewURL || (deploymentHost ? new URL(path, `https://${deploymentHost}`).href : "");
  for (const file of [...assets, "LICENSE-MIT.txt", "COPYRIGHT.md"]) {
    const destination = join(directory, file);
    mkdirSync(dirname(destination), { recursive: true });
    cpSync(join(root, file), destination);
  }
  console.log(`Built ${path} · ${writeEdition(directory, render(address))}`);
}

// The main site rewrites only the metadata, manifest, and worker variants.
// Both mounts share the same publication source and the same static assets.
const canonicalOutput = join(output, "_canonical");
const revision = writeEdition(canonicalOutput, render(canonical, true), { siteMount: true });
writeFileSync(join(canonicalOutput, "manifest.webmanifest"), JSON.stringify({
  ...manifest, id: mount, start_url: mount, scope: mount,
  icons: manifest.icons.map((icon) => ({ ...icon, src: `${mount}/${icon.src}` })),
}, null, 2) + "\n");
writeFileSync(join(output, "robots.txt"), "User-agent: *\nDisallow: /_canonical/\n");
console.log(`Built canonical ${mount} · ${revision}`);
