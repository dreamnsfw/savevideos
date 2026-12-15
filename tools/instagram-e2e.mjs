import { chromium } from "playwright";
import fs from "node:fs/promises";
import crypto from "node:crypto";
const base = process.env.TEST_BASE_URL || "http://127.0.0.1:3000";
const sample =
  process.env.TEST_MEDIA_URL || "https://www.instagram.com/reel/DdoTrxyO3yd/";
const platform = process.env.TEST_PLATFORM || "Instagram";
const prefix = process.env.TEST_RESULT_PREFIX || "instagram";
if (!/^[a-z0-9-]+$/i.test(prefix)) throw new Error("Invalid result prefix");
const result = { timestamp: new Date().toISOString(), sample, tests: [] };
const check = (name, pass, detail) =>
  result.tests.push({ name, status: pass ? "PASS" : "FAIL", detail });
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH ||
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  acceptDownloads: true,
});
const page = await context.newPage();
try {
  await page.goto(base, { waitUntil: "networkidle" });
  const apiResponse = page.waitForResponse(
    (r) => r.url() === base + "/api/resolve",
  );
  await page.locator("#video-url").fill(sample);
  await page.locator("#video-url").press("Enter");
  await page.waitForFunction(
    () => !document.querySelector("#submit-button").disabled,
    {},
    { timeout: 85000 },
  );
  const visible = await page.locator("#result").isVisible();
  check(
    `${platform} user sample resolves`,
    visible,
    await page.locator("#status").innerText(),
  );
  if (visible) {
    const publicData = await (await apiResponse).json();
    check(
      "upstream URLs and private cache paths are not exposed",
      publicData.formats.every(
        (f) => !("url" in f) && !("localFile" in f) && !("networkPolicy" in f),
      ),
    );
    const stranger = await browser.newContext();
    const forbidden = await stranger.request.get(
      base + "/api/download/" + publicData.id,
    );
    check(
      "download is isolated from other browser sessions",
      forbidden.status() === 404,
    );
    await stranger.close();
    await page.screenshot({
      path: `audit/screenshots/${prefix}-user-result.png`,
    });
    result.formats = await page
      .locator("#format-select option")
      .allTextContents();
    check(
      "unknown quality is not invented",
      result.formats.every((x) => !x.includes("p ·") && !/\bHD\b/.test(x)),
    );
    const [download] = await Promise.all([
      page.waitForEvent("download", { timeout: 45000 }),
      page.locator("#result .download-link").click(),
    ]);
    const file = `audit/downloads/${prefix}-user.mp4`;
    await download.saveAs(file);
    check(`${platform} media file downloaded`, !(await download.failure()));
    const bytes = await fs.readFile(file);
    check("actual MP4 container", bytes.subarray(4, 8).toString() === "ftyp");
    result.file = {
      path: file,
      bytes: bytes.length,
      sha256: crypto.createHash("sha256").update(bytes).digest("hex"),
    };
    await page.evaluate(() => {
      const e = document.createElement("input");
      e.type = "file";
      e.id = "media-qa";
      document.body.append(e);
    });
    await page.locator("#media-qa").setInputFiles(file);
    await page.bringToFront();
    const decoded = await page.evaluate(async () => {
      const v = document.createElement("video");
      v.muted = true;
      v.src = URL.createObjectURL(document.querySelector("#media-qa").files[0]);
      document.body.append(v);
      try {
        await new Promise((resolve, reject) => {
          v.onloadedmetadata = resolve;
          v.onerror = () => reject(new Error("Decoder error"));
          setTimeout(() => reject(new Error("Decoder timeout")), 15000);
        });
        await v.play();
        await new Promise((resolve, reject) => {
          const timer = setTimeout(
            () => reject(new Error("Playback did not advance")),
            15000,
          );
          v.ontimeupdate = () => {
            if (v.currentTime > 0.2) {
              clearTimeout(timer);
              resolve();
            }
          };
        });
        return {
          duration: v.duration,
          width: v.videoWidth,
          height: v.videoHeight,
          currentTime: v.currentTime,
          decodedAudioBytes: v.webkitAudioDecodedByteCount ?? null,
          decodedVideoBytes: v.webkitVideoDecodedByteCount ?? null,
        };
      } finally {
        v.pause();
        URL.revokeObjectURL(v.src);
      }
    });
    result.file.decoded = decoded;
    check(
      `${platform} MP4 decodes and plays`,
      decoded.width > 0 && decoded.height > 0 && decoded.currentTime > 0,
      decoded,
    );
    check(
      `${platform} audio decodes`,
      decoded.decodedAudioBytes > 0,
      decoded.decodedAudioBytes,
    );
  }
} catch (e) {
  check(`${platform} E2E execution`, false, e.stack);
} finally {
  await browser.close();
  await fs.writeFile(
    `audit/${prefix}-e2e-results.json`,
    JSON.stringify(result, null, 2),
  );
}
console.log(JSON.stringify(result, null, 2));
if (result.tests.some((t) => t.status === "FAIL")) process.exitCode = 1;
