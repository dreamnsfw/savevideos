import { chromium } from "playwright";
import fs from "node:fs/promises";
import { ffmpegPath } from "../server/merge.js";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
const context = await browser.newContext({
  acceptDownloads: true,
  viewport: { width: 1440, height: 900 },
});
const page = await context.newPage(),
  report = { timestamp: new Date().toISOString(), tests: [], errors: [] };
page.on("pageerror", (e) => report.errors.push(e.message));
try {
  for (const [key, path, url, download] of [
    [
      "facebook",
      "/facebook-video-downloader/",
      "https://www.facebook.com/video.php?v=274175099429670",
      true,
    ],
    [
      "pinterest",
      "/pinterest-video-downloader/",
      "https://www.pinterest.com/pin/664281013778109217/",
      true,
    ],
    [
      "tiktok-mp3",
      "/tiktok-to-mp3/",
      "https://www.tiktok.com/@islam_baraa11/video/7689546577026829589",
      true,
    ],
    [
      "vk",
      "/vk-video-downloader/",
      "https://vk.com/video205387401_165548505",
      true,
    ],
    ["vimeo", "/vimeo-video-downloader/", "https://vimeo.com/1084537", false],
    [
      "dailymotion",
      "/dailymotion-video-downloader/",
      "https://www.dailymotion.com/video/x93blhi",
      true,
    ],
  ]) {
    const record = { key, path };
    try {
      await page.goto("http://127.0.0.1:3000" + path);
      await page.locator("#video-url").fill(url);
      await page.locator("#submit-button").click();
      await page.locator("#result:not([hidden])").waitFor({ timeout: 120000 });
      record.title = await page.locator("#result h2").innerText();
      record.formats = await page
        .locator("#format-select option")
        .allTextContents();
      const choices = await page
        .locator("#format-select option")
        .evaluateAll((xs) =>
          xs.map((x) => ({ id: x.value, label: x.textContent })),
        );
      const choice =
        choices.find((x) => /360p|480p/.test(x.label)) || choices[0];
      if (await page.locator(".quality-picker").isVisible()) {
        await page.locator(".quality-picker summary").click();
        await page
          .getByRole("radio", { name: choice.label, exact: true })
          .check();
      }
      if (download) {
        const pending = page.waitForEvent("download", { timeout: 420000 });
        await page.locator("#result .download-link").click();
        const file = await pending;
        if (await file.failure()) throw new Error(await file.failure());
        const output = `audit/downloads/${key}-browser.${key === "tiktok-mp3" ? "mp3" : "mp4"}`;
        await file.saveAs(output);
        await promisify(execFile)(
          ffmpegPath,
          ["-v", "error", "-i", output, "-f", "null", "-"],
          { windowsHide: true, timeout: 120000 },
        );
        record.bytes = (await fs.stat(output)).size;
        record.downloadAndDecode = true;
      }
      await page.screenshot({
        path: `audit/screenshots/provider-${key}.png`,
        fullPage: false,
      });
      record.status = "PASS";
    } catch (e) {
      record.status = "FAIL";
      record.message = e.message;
      record.visibleStatus = await page
        .locator("#status")
        .innerText()
        .catch(() => "");
    }
    report.tests.push(record);
    console.log(JSON.stringify(record));
  }
} finally {
  await browser.close();
}
await fs.writeFile(
  "audit/providers-browser-results.json",
  JSON.stringify(report, null, 2),
);
if (report.tests.some((x) => x.status !== "PASS") || report.errors.length)
  process.exitCode = 1;
