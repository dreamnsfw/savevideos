import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const config = {
  $schema: "https://openapi.vercel.sh/vercel.json",
  framework: "container",
  redirects: [
    {
      source: "/102-youtube-music-downloader-17xN.html",
      destination: "/youtube-music-downloader/",
      permanent: true,
    },
  ],
};
await fs.writeFile(
  path.join(root, "vercel.json"),
  `${JSON.stringify(config, null, 2)}\n`,
);
console.log("Wrote Vercel container runtime configuration.");
