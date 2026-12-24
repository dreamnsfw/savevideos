import { chromium } from "playwright";
import fs from "node:fs/promises";
import crypto from "node:crypto";
const base = process.env.TEST_BASE_URL || "http://127.0.0.1:3000";
const sampleUrl = new URL(
  process.env.TEST_YOUTUBE_URL || "https://www.youtube.com/watch?v=aqz-KE-bpKQ",
);
sampleUrl.searchParams.delete("si");
const sample = sampleUrl.href;
const prefix = process.env.TEST_RESULT_PREFIX || "youtube";
if (!/^[a-z0-9-]+$/i.test(prefix))
  throw new Error("Invalid TEST_RESULT_PREFIX");
const result = { timestamp: new Date().toISOString(), sample, tests: [] };
const check = (name, ok, detail) =>
  result.tests.push({ name, status: ok ? "PASS" : "FAIL", detail });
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
  const health = await context.request.get(base + "/api/health");
  check(
    "YouTube adapter installed",
    (await health.json()).adapters.includes("youtube-public-combined-mp4"),
  );
  await page.locator("#video-url").fill(sample);
  await page.locator("#video-url").press("Enter");
  await page.waitForFunction(
    () => !document.querySelector("#submit-button").disabled,
    {},
    { timeout: 85000 },
  );
  const visible = await page.locator("#result").isVisible();
  const message = await page.locator("#status").innerText();
  if (
    !visible &&
    /not publicly available|requires sign-in|verification challenge/i.test(
      message,
    )
  ) {
    result.tests.push({
      name: "public YouTube resolves",
      status: "BLOCKED",
      detail: message,
    });
    check("unavailable source reports an explicit error", true, message);
  } else check("public YouTube resolves", visible, message);
  await page.screenshot({ path: `audit/screenshots/${prefix}-result.png` });
  if (visible) {
    const options = await page
      .locator("#format-select option")
      .allTextContents();
    result.formats = options;
    if (process.env.TEST_QUALITY) {
      const choice = options.find((label) =>
        label.includes(` · ${process.env.TEST_QUALITY}p`),
      );
      if (!choice)
        throw new Error(
          `Requested quality ${process.env.TEST_QUALITY} missing: ${options.join(", ")}`,
        );
      if (await page.locator(".quality-picker").isVisible()) {
        await page.locator(".quality-picker summary").click();
        await page.getByRole("radio", { name: choice, exact: true }).check();
      }
      result.selectedQuality = choice;
    }
    await page.waitForFunction(
      () => {
        const image = document.querySelector(".result-thumbnail");
        return image?.complete && image.naturalWidth > 0;
      },
      {},
      { timeout: 15000 },
    );
    check(
      "video thumbnail loads",
      await page
        .locator(".result-thumbnail")
        .evaluate((img) => img.complete && img.naturalWidth > 0),
    );
    check(
      "duration displayed",
      (await page.locator(".result-duration").innerText()).includes(
        "Duration:",
      ),
    );
    for (const width of [1440, 768, 390]) {
      await page.setViewportSize({ width, height: 900 });
      check(
        `result fits ${width}`,
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.screenshot({
      path: `audit/screenshots/${prefix}-quality.png`,
      fullPage: true,
    });
    check(
      "real available video and audio format",
      options.some((x) => x.includes("Video + audio")) &&
        options
          .filter((x) => x.includes("MP4"))
          .every((x) => x.includes("Video + audio")),
    );
    console.log("Resolving complete; downloading the actual media file.");
    const [download] = await Promise.all([
      page.waitForEvent("download", { timeout: 440000 }),
      page.locator("#result .download-link").click(),
    ]);
    const file = `audit/downloads/${process.env.TEST_RESULT_PREFIX ? prefix : "youtube-blender"}.mp4`;
    let saveTimer;
    try {
      await Promise.race([
        download.saveAs(file),
        new Promise((_, reject) => {
          saveTimer = setTimeout(
            () => reject(new Error("Download exceeded test deadline")),
            210000,
          );
        }),
      ]);
    } finally {
      clearTimeout(saveTimer);
    }
    check(
      "YouTube file downloaded",
      !(await download.failure()),
      await download.failure(),
    );
    const bytes = await fs.readFile(file);
    check("download is MP4 bytes", bytes.subarray(4, 8).toString() === "ftyp");
    result.file = {
      path: file,
      bytes: bytes.length,
      sha256: crypto.createHash("sha256").update(bytes).digest("hex"),
    };
    await page.evaluate(() => {
      const input = document.createElement("input");
      input.type = "file";
      input.id = "qa-media-input";
      document.body.append(input);
    });
    await page.locator("#qa-media-input").setInputFiles(file);
    await page.bringToFront();
    const decoded = await page.evaluate(async () => {
      const f = document.querySelector("#qa-media-input").files[0],
        v = document.createElement("video");
      v.muted = true;
      v.src = URL.createObjectURL(f);
      document.body.append(v);
      try {
        await new Promise((resolve, reject) => {
          v.onloadedmetadata = resolve;
          v.onerror = () => reject(new Error("Media decode failed"));
          setTimeout(() => reject(new Error("Metadata timeout")), 15000);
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
      "YouTube MP4 decodes and plays",
      decoded.duration > 0 && decoded.width > 0 && decoded.currentTime > 0,
      decoded,
    );
    check(
      "audio stream decodes",
      decoded.decodedAudioBytes > 0,
      decoded.decodedAudioBytes,
    );
  }
} catch (e) {
  check("YouTube E2E execution", false, e.stack);
} finally {
  await browser.close();
  await fs.writeFile(
    `audit/${prefix}-e2e-results.json`,
    JSON.stringify(result, null, 2),
  );
}
console.log(JSON.stringify(result, null, 2));
if (result.tests.some((t) => t.status === "FAIL")) process.exitCode = 1;
