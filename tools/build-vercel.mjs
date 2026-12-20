import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { renderPage, routes } from "../server/views.js";
import { DEFAULT_ALLOWED_HOSTS } from "../server/security.js";
import { youtubeEnabled } from "../server/youtube.js";
import { instagramEnabled } from "../server/instagram.js";
import { tiktokEnabled } from "../server/tiktok.js";
import { mergeEnabled } from "../server/merge.js";
import { sitemapPaths } from "../server/seo.js";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const publicDir = path.join(root, "public");
const origin = new URL(
  process.env.PUBLIC_ORIGIN ||
    (process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "http://127.0.0.1:3000"),
).origin;
const indexable = process.env.INDEXABLE === "true";
const availability = {
  youtubeEnabled,
  instagramEnabled,
  tiktokEnabled,
  processingEnabled: mergeEnabled,
};
const pagePaths = new Set(["/", ...routes.keys()]);

await fs.rm(path.join(publicDir, "_pages"), { recursive: true, force: true });
await fs.mkdir(path.join(publicDir, "_pages"), { recursive: true });

for (const [index, pagePath] of [...pagePaths].entries()) {
  const file = `${index}.html`;
  const html = renderPage(pagePath, {
    publicOrigin: origin,
    indexable,
    allowedHosts: DEFAULT_ALLOWED_HOSTS,
    youtubeEnabled,
    instagramEnabled,
    tiktokEnabled,
  });
  await fs.writeFile(path.join(publicDir, "_pages", file), html);
}

const robots = indexable
  ? `User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ${origin}/sitemap.xml\n`
  : "User-agent: *\nDisallow: /\n";
if (indexable) await fs.writeFile(path.join(publicDir, "robots.txt"), robots);

const sitemap = indexable ? sitemapPaths(availability) : [];
const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...sitemap.map((page) => `<url><loc>${origin}${page}</loc></url>`),
  "</urlset>",
].join("");
if (indexable) await fs.writeFile(path.join(publicDir, "sitemap.xml"), xml);

console.log(`Generated ${pagePaths.size} routes for ${origin}.`);
