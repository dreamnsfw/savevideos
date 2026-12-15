import { Readable } from "node:stream";
import fs from "node:fs/promises";
import { createReadStream } from "node:fs";
import crypto from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { extractYouTube } from "../server/youtube.js";
import { createRangeClient } from "../server/range-download.js";
import { openMedia } from "../server/media.js";
import { prepareMerged, ffmpegPath } from "../server/merge.js";
const report = {
  timestamp: new Date().toISOString(),
  url: "https://www.youtube.com/watch?v=qtpvsg0Pgic",
  quality: 720,
  rangeRejectionInjected: true,
  fullRequests: 0,
};
let prepared;
try {
  const media = await extractYouTube(report.url, { maxBytes: 536870912 });
  const format = media.formats.find((f) => f.height === 720);
  if (!format) throw new Error("720p missing");
  report.fallback = format.hlsFallback ? "hls" : "complete";
  report.hlsFormatIds = format.hlsFallback?.segmented.ids;
  const client = createRangeClient({
    request: async () =>
      Object.assign(Readable.from([]), { statusCode: 200, headers: {} }),
    openFull: async (...args) => {
      report.fullRequests++;
      return openMedia(...args);
    },
  });
  const started = Date.now();
  prepared = await prepareMerged(
    format,
    { maxBytes: 536870912 },
    { download: client.downloadRanges },
  );
  report.elapsedMs = Date.now() - started;
  report.bytes = prepared.size;
  await promisify(execFile)(
    ffmpegPath,
    ["-v", "error", "-i", prepared.file, "-f", "null", "-"],
    { windowsHide: true, timeout: 180000, maxBuffer: 65536 },
  );
  report.fullDecode = true;
  const metadata = await promisify(execFile)(
    ffmpegPath,
    ["-hide_banner", "-i", prepared.file],
    { windowsHide: true, maxBuffer: 65536 },
  ).catch((e) => e);
  const dimensions = /Video:[^\n]*? (\d{2,5})x(\d{2,5})/.exec(
    String(metadata.stderr),
  );
  report.width = Number(dimensions?.[1]);
  report.height = Number(dimensions?.[2]);
  report.audio = /Audio:/.test(String(metadata.stderr));
  const hash = crypto.createHash("sha256");
  for await (const chunk of createReadStream(prepared.file)) hash.update(chunk);
  report.sha256 = hash.digest("hex");
  if (
    report.height !== 720 ||
    !report.audio ||
    report.fullRequests !== (report.fallback === "hls" ? 0 : 2)
  )
    throw new Error("Unexpected result");
  report.status = "PASS";
} catch (e) {
  report.status = "FAIL";
  report.error = e.message;
} finally {
  await prepared?.cleanup();
}
await fs.writeFile(
  "audit/range-fallback-live.json",
  JSON.stringify(report, null, 2),
);
console.log(JSON.stringify(report, null, 2));
if (report.status !== "PASS") process.exitCode = 1;
