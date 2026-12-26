import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { sitemapPaths } from "../server/seo.js";

import { pageOperation } from "../server/capabilities.js";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const origin = new URL(process.env.SEO_ORIGIN || "https://www.savevideos.us");
if (origin.protocol !== "https:" || origin.pathname !== "/")
  throw new Error("SEO_ORIGIN must be the site's HTTPS origin only.");

const paths = sitemapPaths({
  youtubeEnabled: true,
  instagramEnabled: true,
  tiktokEnabled: true,
  processingEnabled: true,
});
const xmlEscape = (value) =>
  String(value).replace(/[&<>"']/g, (char) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[
      char
    ],
  );
const groups = [[], [], []];
for (const page of paths) {
  const op = pageOperation(page);
  const group = page === "/" || op === "information" ? 0 : op === "convert" ? 2 : 1;
  groups[group].push(origin.origin + page);
}
if (new Set(paths).size !== paths.length) throw new Error("Duplicate sitemap URL");
function xml(tag, entry, urls) {
  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<${tag} xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
    ...urls.map(url => `  <${entry}><loc>${xmlEscape(url)}</loc></${entry}>`),
    `</${tag}>`,
    "",
  ].join("\n");
  if (!urls.length || urls.length > 50000 || Buffer.byteLength(body) > 50 * 1024 * 1024)
    throw new Error("Invalid sitemap size");
  return body;
}
const children = groups.map((urls, i) => ({
  file: `sitemap-${i + 1}.xml`,
  body: xml("urlset", "url", urls),
}));
const sitemap = xml("sitemapindex", "sitemap", children.map(({file}) => origin.origin + "/" + file));
const robots = [
  "User-agent: *",
  "Allow: /",
  "Disallow: /api/",
  `Sitemap: ${origin.origin}/sitemap.xml`,
  "",
].join("\n");

await Promise.all([
  ...children.map(({file, body}) => fs.writeFile(path.join(root, "public", file), body)),
  fs.writeFile(path.join(root, "public", "sitemap.xml"), sitemap, "utf8"),
  fs.writeFile(path.join(root, "public", "robots.txt"), robots, "utf8"),
]);
console.log(`Wrote public/robots.txt and public/sitemap.xml (${paths.length} canonical URLs for ${origin.origin}).`);
