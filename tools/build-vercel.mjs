import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { renderPage, routes } from "../server/views.js";
import { DEFAULT_ALLOWED_HOSTS } from "../server/security.js";
import { youtubeEnabled } from "../server/youtube.js";
import { instagramEnabled } from "../server/instagram.js";
import { tiktokEnabled } from "../server/tiktok.js";
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const publicDir = path.join(root, "public");
const origin = new URL(
  process.env.PUBLIC_ORIGIN ||
    (process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "http://127.0.0.1:3000"),
).origin;
const indexable = process.env.INDEXABLE === "true";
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

// The checked-in robots.txt and sitemap files are served unchanged.
console.log(`Generated ${pagePaths.size} routes for ${origin}.`);
