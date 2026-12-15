import fs from "node:fs/promises";
import crypto from "node:crypto";
const download = JSON.parse(
  await fs.readFile("audit/youtube-hd-e2e-results.json", "utf8"),
);
const metadata = JSON.parse(
  await fs.readFile("audit/metadata-results.json", "utf8"),
);
const bytes = await fs.readFile(download.file.path);
const main = metadata.checks.find((c) => c.path === "/");
const report = {
  timestamp: new Date().toISOString(),
  sources: [
    "audit/youtube-hd-e2e-results.json",
    "audit/metadata-results.json",
    download.file.path,
  ],
  file: download.file,
  tests: [],
};
const check = (name, ok) =>
  report.tests.push({ name, status: ok ? "PASS" : "FAIL" });
check(
  "downloaded HD file SHA256 matches actual browser download",
  crypto.createHash("sha256").update(bytes).digest("hex") ===
    download.file.sha256,
);
check(
  "downloaded file is 1920x1080 with decoded video and audio",
  download.file.decoded.width === 1920 &&
    download.file.decoded.height === 1080 &&
    download.file.decoded.decodedAudioBytes > 0 &&
    download.file.decoded.decodedVideoBytes > 0,
);
check(
  "source qualities 1080,720,480,360 are offered",
  [1080, 720, 480, 360].every((h) =>
    main?.formats.some((f) => f.includes(` ${h}p `)),
  ),
);
check(
  "thumbnails finish loading on video, subtitles and transcript",
  metadata.checks.length === 3 &&
    metadata.checks.every((c) => c.image.width > 0 && c.image.height > 0),
);
check(
  "all three operations show actual duration",
  metadata.checks.every((c) => c.duration === "Duration: 8:39"),
);
check(
  "result cards fit desktop, tablet and mobile",
  metadata.checks.every(
    (c) => c.widths.length === 3 && c.widths.every((w) => !w.overflow),
  ),
);
report.priorCheckFailure = {
  artifact: "audit/youtube-hd-e2e-results.json",
  check: "video thumbnail loads",
  reason:
    "The old wait tested naturalWidth before the progressive JPEG completed. The final targeted browser test waits for complete AND naturalWidth; the downloaded HD file was already valid. Historical result retained.",
};
await fs.writeFile(
  "audit/quality-verification.json",
  JSON.stringify(report, null, 2),
);
console.log(JSON.stringify(report, null, 2));
if (report.tests.some((t) => t.status === "FAIL")) process.exitCode = 1;
