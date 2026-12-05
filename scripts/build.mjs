import { cpSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const output = join(root, "dist");
const coverImage = "publication/media/social-preview.jpg";
const configuredURL = process.env.SIGNALS_PUBLICATION_URL;
const deploymentHost = process.env.VERCEL_URL;
const indexable = process.env.SIGNALS_INDEXABLE === "1";
const canonical = "https://secondrealm.art/signals";
const assets = [
  "reader/book.js", "reader/menu.js", "reader/install.js", "reader/book.css",
  "publication/book.css", "publication/22 Signals.pdf", "manifest.webmanifest",
  ...readdirSync(join(root, "publication/media")).filter((name) => /\.(png|jpg)$/.test(name)).sort().map((name) => `publication/media/${name}`),
  ...readdirSync(join(root, "assets/fonts")).filter((name) => name === "OFL.txt" || name.endsWith(".woff2")).sort().map((name) => `assets/fonts/${name}`),
];

if (configuredURL) {
  const url = new URL(configuredURL);
  if (url.protocol !== "https:" || url.username || url.password || url.hash || url.search) {
    throw Error("SIGNALS_PUBLICATION_URL must be an HTTPS publication URL without credentials, a query, or a fragment.");
  }
}
if (indexable && configuredURL !== canonical) {
  throw Error("Indexing requires SIGNALS_PUBLICATION_URL=https://secondrealm.art/signals.");
}

const markup = readFileSync(join(root, "index.html"), "utf8");
const worker = readFileSync(join(root, "reader/service-worker.js"), "utf8");
const digest = createHash("sha256").update(worker);
for (const file of assets) digest.update(file).update(readFileSync(join(root, file)));
const seed = digest.digest("hex");

function attribute(value) {
  return value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
}

for (const path of ["/", "/signals/"]) {
  const directory = path === "/" ? output : join(output, "signals");
  const address = configuredURL || (deploymentHost ? new URL(path, `https://${deploymentHost}`).href : "");
  const metadata = ['<meta name="signals-service-worker" content="./sw.js">'];
  if (address) {
    const image = new URL(coverImage, `${address.replace(/\/$/, "")}/`).href;
    const values = [
      ["meta", "name", "signals-share-url", address],
      ["meta", "property", "og:url", address],
      ["meta", "property", "og:image", image],
      ["meta", "property", "og:image:alt", "22 Signals cover with turquoise 22 on deep teal"],
      ["meta", "name", "twitter:image", image],
      ["meta", "name", "twitter:image:alt", "22 Signals cover with turquoise 22 on deep teal"],
    ];
    metadata.push(`<link rel="canonical" href="${attribute(address)}">`);
    metadata.push(...values.map(([tag, key, name, value]) =>
      `<${tag} ${key}="${name}" content="${attribute(value)}">`));
  }
  let html = markup.replace("<!-- Deployment metadata -->", metadata.join("\n  "));
  if (indexable && path === "/signals/") html = html.replace('content="noindex, nofollow"', 'content="index, follow"');
  const revision = createHash("sha256").update(seed).update(html).digest("hex").slice(0, 16);
  mkdirSync(directory, { recursive: true });
  for (const file of assets) {
    const destination = join(directory, file);
    mkdirSync(join(destination, ".."), { recursive: true });
    cpSync(join(root, file), destination);
  }
  cpSync(join(root, "LICENSE-MIT.txt"), join(directory, "LICENSE-MIT.txt"));
  cpSync(join(root, "COPYRIGHT.md"), join(directory, "COPYRIGHT.md"));
  writeFileSync(join(directory, "index.html"), html);
  writeFileSync(join(directory, "sw.js"), worker.replace("__SIGNALS_REVISION__", revision)
    .replace("/* SIGNALS_ASSET_LIST */ []", JSON.stringify(["index.html", ...assets.map(encodeURI)])));
  console.log(`Built ${path} · ${revision}`);
}
