import { resolveSource } from "../server/source-resolver.js";
import { openMedia } from "../server/media.js";
import { ffmpegPath } from "../server/merge.js";
import { createReadStream, createWriteStream } from "node:fs";
import fs from "node:fs/promises";
import { pipeline } from "node:stream/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
const report = [];
for (const [key, url, audioOnly] of [
  ["pinterest", "https://www.pinterest.com/pin/664281013778109217/", false],
  [
    "tiktok-mp3",
    "https://www.tiktok.com/@islam_baraa11/video/7689546577026829589",
    true,
  ],
]) {
  let result;
  try {
    result = await resolveSource(url, { maxBytes: 104857600, audioOnly });
    const f = result.formats[0],
      output = `audit/downloads/${key}-verified.${f.extension}`;
    const stream = f.localFile
      ? createReadStream(f.localFile)
      : (await openMedia(f.url, { ...f.networkPolicy, maxBytes: 104857600 }))
          .stream;
    await pipeline(stream, createWriteStream(output));
    await promisify(execFile)(
      ffmpegPath,
      ["-v", "error", "-i", output, "-f", "null", "-"],
      { windowsHide: true, timeout: 120000 },
    );
    report.push({
      key,
      status: "PASS",
      bytes: (await fs.stat(output)).size,
      formats: result.formats.map(({ label }) => label),
      duration: result.duration,
    });
  } catch (e) {
    report.push({ key, status: "FAIL", message: e.message });
  } finally {
    await result?.cleanup?.();
  }
  console.log(report.at(-1));
}
await fs.writeFile(
  "audit/public-provider-downloads.json",
  JSON.stringify(report, null, 2),
);
if (report.some((x) => x.status !== "PASS")) process.exitCode = 1;
