import { chromium } from "playwright";
import fs from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import path from "node:path";
import { ffmpegPath } from "../server/merge.js";
import { conversionProfiles } from "../server/conversion.js";
const base = process.env.TEST_ORIGIN || "http://127.0.0.1:3000";
const exec = promisify(execFile),
  dir = path.resolve("audit/conversion-fixtures");
await fs.mkdir(dir, { recursive: true });
await exec(
  ffmpegPath,
  [
    "-y",
    "-f",
    "lavfi",
    "-i",
    "testsrc=size=320x180:rate=15",
    "-f",
    "lavfi",
    "-i",
    "sine=frequency=440:sample_rate=44100",
    "-t",
    "2",
    "-c:v",
    "libx264",
    "-pix_fmt",
    "yuv420p",
    "-c:a",
    "aac",
    "-threads",
    "2",
    path.join(dir, "sample.mp4"),
  ],
  { windowsHide: true, timeout: 30000 },
);
for (const ext of ["mov", "mkv"])
  await exec(
    ffmpegPath,
    [
      "-y",
      "-i",
      path.join(dir, "sample.mp4"),
      "-c",
      "copy",
      path.join(dir, "sample." + ext),
    ],
    { windowsHide: true, timeout: 30000 },
  );
await exec(
  ffmpegPath,
  [
    "-y",
    "-i",
    path.join(dir, "sample.mp4"),
    "-c:v",
    "libvpx-vp9",
    "-b:v",
    "200k",
    "-c:a",
    "libopus",
    "-threads",
    "2",
    path.join(dir, "sample.webm"),
  ],
  { windowsHide: true, timeout: 30000 },
);
const report = { timestamp: new Date().toISOString(), tools: [], errors: [] };
const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
try {
  const page = await browser.newPage({ acceptDownloads: true });
  page.on("pageerror", (e) => report.errors.push(e.message));
  for (const [tool, p] of Object.entries(conversionProfiles)) {
    const row = { tool, path: p.path };
    try {
      await page.goto(base + p.path);
      const ext = p.accept[0];
      await page
        .locator("#conversion-file")
        .setInputFiles(path.join(dir, "sample." + ext));
      if (tool === "mp4-to-gif")
        await page.locator('input[name="duration"]').fill("1");
      const waiting = page
        .waitForEvent("download", { timeout: 120000 })
        .catch(() => null);
      await page.locator("#convert-submit").click();
      await page.waitForFunction(
        () => !document.querySelector("#convert-submit").disabled,
        {},
        { timeout: 120000 },
      );
      row.message = await page.locator("#convert-status").innerText();
      if (await page.locator("#convert-result a").count())
        await page.locator("#convert-result a").click();
      else if (!row.message.includes("downloaded"))
        throw new Error(row.message);
      const download = await waiting;
      if (!download) throw new Error("No file received");
      const file = path.join(dir, tool + "." + p.extension);
      await download.saveAs(file);
      row.bytes = (await fs.stat(file)).size;
      row.filename = download.suggestedFilename();
      await exec(
        ffmpegPath,
        [
          "-v",
          "error",
          "-protocol_whitelist",
          "file,pipe",
          "-i",
          file,
          "-f",
          "null",
          "-",
        ],
        { windowsHide: true, timeout: 30000 },
      );
      row.status = "PASS";
      row.decoded = true;
      await page.setViewportSize({ width: 390, height: 844 });
      row.mobileOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth + 1,
      );
      await page.screenshot({
        path: `audit/screenshots/converter-${tool}.png`,
        fullPage: true,
      });
    } catch (e) {
      row.status = "FAIL";
      row.error = e.message;
    }
    report.tools.push(row);
    console.log(JSON.stringify(row));
  }
  const invalid = await page.request.post(
    base + "/api/convert?tool=mp4-to-mp3&filename=bad.mp4",
    {
      headers: { "Content-Type": "application/octet-stream" },
      data: Buffer.from("<html>this is not a video</html>"),
    },
  );
  report.rejectsFakeVideo = invalid.status() === 415;
  const r = await page.request.post(
    base + "/api/convert?tool=missing&filename=bad.mp4",
    {
      headers: { "Content-Type": "application/octet-stream" },
      data: Buffer.alloc(20),
    },
  );
  report.rejectsUnknownTool = r.status() === 404;
} finally {
  await browser.close();
  await fs.writeFile(
    "audit/conversion-results.json",
    JSON.stringify(report, null, 2),
  );
}
if (
  report.tools.some((t) => t.status !== "PASS" || t.mobileOverflow) ||
  report.errors.length ||
  !report.rejectsFakeVideo ||
  !report.rejectsUnknownTool
)
  process.exitCode = 1;
