import { cpSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const output = join(root, "dist");
const coverImage = "publication/media/social-preview.jpg";
const previewURL = process.env.PUBLICATION_PREVIEW_URL;
const deploymentHost = process.env.VERCEL_URL;
const canonical = "https://secondrealm.art/22";
const mount = new URL(canonical).pathname;
const assets = [
  "reader/book.js", "reader/menu.js", "reader/install.js", "reader/book.css",
  "publication/book.css", "publication/22.pdf", "manifest.webmanifest",
  ...readdirSync(join(root, "publication/media")).filter((name) => /\.(png|jpg)$/.test(name)).sort().map((name) => `publication/media/${name}`),
  ...readdirSync(join(root, "assets/fonts")).filter((name) => name === "OFL.txt" || name.endsWith(".woff2")).sort().map((name) => `assets/fonts/${name}`),
];

if (previewURL) {
  const url = new URL(previewURL);
  if (url.protocol !== "https:" || url.username || url.password || url.hash || url.search) {
    throw Error("PUBLICATION_PREVIEW_URL must be an HTTPS publication URL without credentials, a query, or a fragment.");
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

function render(address, siteMount, indexable = false) {
  const metadata = [`<meta name="publication-service-worker" content="${siteMount ? siteMount + "/sw.js" : "./sw.js"}">`];
  if (siteMount) metadata.push(`<meta name="publication-worker-scope" content="${siteMount}">`);

  if (address) {
    const image = new URL(coverImage, `${address.replace(/\/$/, "")}/`).href;
    const values = [
      ["name", "publication-share-url", address],
      ["property", "og:url", address],
      ["property", "og:image", image],
      ["property", "og:image:alt", "22 cover with a turquoise title block on deep teal"],
      ["name", "twitter:image", image],
      ["name", "twitter:image:alt", "22 cover with a turquoise title block on deep teal"],
    ];
    metadata.push(`<link rel="canonical" href="${attribute(address)}">`);
    metadata.push(...values.map(([key, name, value]) =>
      `<meta ${key}="${name}" content="${attribute(value)}">`));
  }
  const html = markup.replace("<!-- Deployment metadata -->", metadata.join("\n  "));
  if (!siteMount) return html;
  const page = indexable ? html.replace('content="noindex, nofollow"', 'content="index, follow"') : html;
  return page.replace(/(href|src)="((?:manifest\.webmanifest|reader\/|publication\/)[^"]*)"/g, `$1="${siteMount}/$2"`);
}

function writeEdition(directory, html, { siteMount = false } = {}) {
  const revision = createHash("sha256").update(seed).update(html).digest("hex").slice(0, 16);
  mkdirSync(directory, { recursive: true });
  writeFileSync(join(directory, "index.html"), html);
  writeFileSync(join(directory, "sw.js"), worker.replace("__PUBLICATION_REVISION__", revision)
    .replace("/* PUBLICATION_ASSET_LIST */ []", JSON.stringify(assets.map(encodeURI)))
    .replace("/* PUBLICATION_CANONICAL_MOUNT */ false", String(siteMount)));
  return revision;
}

function copyAssets(directory) {
  for (const file of [...assets, "LICENSE-MIT.txt", "COPYRIGHT.md"]) {
    const destination = join(directory, file);
    mkdirSync(dirname(destination), { recursive: true });
    cpSync(join(root, file), destination);
  }
}

function writeWebsiteEdition(directory, address, path, indexable) {
  const revision = writeEdition(directory, render(address, path, indexable), { siteMount: true });
  writeFileSync(join(directory, "manifest.webmanifest"), JSON.stringify({
    ...manifest, id: path, start_url: path, scope: path,
    icons: manifest.icons.map((icon) => ({ ...icon, src: `${path}/${icon.src}` })),
  }, null, 2) + "\n");
  return revision;
}

copyAssets(output);
const address = previewURL || (deploymentHost ? `https://${deploymentHost}/` : "");
console.log(`Built standalone · ${writeEdition(output, render(address))}`);

copyAssets(join(output, mount.slice(1)));
const canonicalOutput = join(output, "_canonical", mount.slice(1));
console.log(`Built canonical ${mount} · ${writeWebsiteEdition(canonicalOutput, canonical, mount, true)}`);

// Transitional output keeps the previous website rewrite working until cutover.
copyAssets(join(output, "signals"));
cpSync(join(root, "publication", "22.pdf"), join(output, "signals", "publication", "22 Signals.pdf"));
writeWebsiteEdition(join(output, "_canonical"), "https://secondrealm.art/signals", "/signals", false);

cpSync(join(root, "reader/retire-legacy-worker.js"), join(output, "_canonical", "retire-legacy-worker.js"));
writeFileSync(join(output, "robots.txt"), "User-agent: *\nDisallow: /_canonical/\n");
