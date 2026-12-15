import https from "node:https";
import fs from "node:fs/promises";
import { resolveMediaTarget } from "../server/security.js";
const sample = "https://vimeo.com/1084537";
const rows = [];
for (const url of [
  `https://vimeo.com/api/oembed.json?url=${encodeURIComponent(sample)}`,
  "https://player.vimeo.com/video/1084537/config",
]) {
  const target = await resolveMediaTarget(url, {
    allowedHosts: ["vimeo.com", "player.vimeo.com"],
  });
  const row = await new Promise((resolve, reject) => {
    const req = https.get(
      target.url,
      { lookup: target.lookup, agent: false, timeout: 15000 },
      (res) => {
        let bytes = 0;
        const chunks = [];
        res.on("data", (c) => {
          bytes += c.length;
          if (bytes > 1024 * 1024) {
            req.destroy(new Error("Probe exceeded size limit"));
            return;
          }
          chunks.push(c);
        });
        res.on("end", () => {
          let info;
          try {
            info = JSON.parse(Buffer.concat(chunks).toString("utf8"));
          } catch {}
          resolve({
            url,
            status: res.statusCode,
            bodyBytes: bytes,
            ...(info
              ? {
                  keys: Object.keys(info),
                  title: info.title,
                  author: info.author_name,
                  hasFileLinks: !!(
                    info.files ||
                    info.download ||
                    info.request?.files?.progressive
                  ),
                }
              : {}),
          });
        });
      },
    );
    req.on("timeout", () => req.destroy(new Error("Probe timeout")));
    req.on("error", reject);
  }).catch((e) => ({ url, status: "BLOCKED", reason: e.message }));
  rows.push(row);
}
const report = {
  timestamp: new Date().toISOString(),
  sample,
  status: "BLOCKED_DOWNLOAD",
  explanation:
    "oEmbed metadata is not a download link. No authentication, cookies or protection workaround used.",
  officialDocs:
    "https://help.vimeo.com/hc/en-us/articles/12427806914577-About-video-file-download-links-from-the-API",
  requests: rows,
};
await fs.writeFile(
  "audit/vimeo-investigation.json",
  JSON.stringify(report, null, 2),
);
console.log(JSON.stringify(report, null, 2));
