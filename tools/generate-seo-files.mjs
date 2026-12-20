import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { sitemapPaths } from "../server/seo.js";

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
const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...paths.map((page) => `  <url><loc>${xmlEscape(origin.origin + page)}</loc></url>`),
  "</urlset>",
  "",
].join("\n");
const robots = [
  "User-agent: *",
  "Allow: /",
  "Disallow: /api/",
  `Sitemap: ${origin.origin}/sitemap.xml`,
  "",
].join("\n");

await Promise.all([
  fs.writeFile(path.join(root, "public", "sitemap.xml"), sitemap, "utf8"),
  fs.writeFile(path.join(root, "public", "robots.txt"), robots, "utf8"),
]);
console.log(`Wrote public/robots.txt and public/sitemap.xml (${paths.length} canonical URLs for ${origin.origin}).`);
