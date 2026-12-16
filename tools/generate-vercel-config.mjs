import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { routes } from "../server/views.js";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const rewrites = [
  { source: "/api/:path*", destination: "/api?__path=/api/:path*" },
];
for (const [index, pagePath] of [...new Set(["/", ...routes.keys()])].entries())
  rewrites.push({ source: pagePath, destination: `/_pages/${index}.html` });

const config = {
  $schema: "https://openapi.vercel.sh/vercel.json",
  functions: { "api/index.js": { maxDuration: 60 } },
  redirects: [
    {
      source: "/102-youtube-music-downloader-17xN.html",
      destination: "/youtube-music-downloader/",
      permanent: true,
    },
  ],
  rewrites,
};
await fs.writeFile(
  path.join(root, "vercel.json"),
  `${JSON.stringify(config, null, 2)}\n`,
);
console.log(`Wrote Vercel routing for ${rewrites.length - 1} pages.`);
