import { chromium } from "playwright";
import fs from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { ffmpegPath } from "../server/merge.js";
const prefix = process.env.TEST_RESULT_PREFIX || "download-repro";
if (!/^[\w-]+$/.test(prefix)) throw new Error("Invalid report prefix");
const report = {
  timestamp: new Date().toISOString(),
  url:
    process.env.TEST_YOUTUBE_URL ||
    "https://www.youtube.com/watch?v=k8GnuzQXwoM",
  quality: Number(process.env.TEST_QUALITY || 720),
  network: [],
};
const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
const page = await browser.newPage({ acceptDownloads: true });
let downloadRequests = 0,
  firstDownloadPath;
report.interruptionInjected = process.env.TEST_INTERRUPT_ONCE === "true";
report.resolveRequests = 0;
page.on("request", (request) => {
  if (new URL(request.url()).pathname === "/api/resolve")
    report.resolveRequests++;
});
if (report.interruptionInjected)
  await page.route("**/api/download/**", async (route) => {
    downloadRequests++;
    const path = new URL(route.request().url()).pathname;
    if (downloadRequests === 1) {
      firstDownloadPath = path;
      return route.abort("connectionreset");
    }
    report.refreshedJob = path !== firstDownloadPath;
    return route.continue();
  });
page.on("requestfailed", (r) => {
  if (new URL(r.url()).pathname.startsWith("/api/"))
    report.network.push({ event: "failed", message: r.failure()?.errorText });
});
page.on("response", (r) => {
  if (new URL(r.url()).pathname.startsWith("/api/download/"))
    report.network.push({
      event: "response",
      status: r.status(),
      length: r.headers()["content-length"],
    });
});
let download;
page.on("download", (d) => {
  download = d;
});
try {
  await page.goto("http://127.0.0.1:3000/");
  await page.locator("#video-url").fill(report.url);
  await page.locator("#submit-button").click();
  await page.waitForFunction(
    () => document.querySelector("#status").dataset.state !== "loading",
    null,
    { timeout: 90000 },
  );
  report.resolveStatus = await page.locator("#status").innerText();
  report.formats = await page
    .locator("#format-select option")
    .allTextContents();
  const quality = report.formats.find((x) =>
    x.includes(` · ${report.quality}p`),
  );
  if (!quality) throw new Error("No 720p format: " + report.resolveStatus);
  if (await page.locator(".quality-picker").isVisible()) {
    await page.locator(".quality-picker summary").click();
    await page.getByRole("radio", { name: quality, exact: true }).check();
  }
  const started = Date.now();
  await page.locator("#result .download-link").click();
  await page.waitForFunction(
    () => document.querySelector("#status").dataset.state !== "loading",
    null,
    { timeout: 440000 },
  );
  report.elapsedMs = Date.now() - started;
  report.message = await page.locator("#status").innerText();
  report.selectedAfterDownload = await page
    .locator("#format-select option:checked")
    .innerText();
  if (!download) throw new Error(report.message);
  const output = `audit/downloads/${prefix}.mp4`;
  await download.saveAs(output);
  report.bytes = (await fs.stat(output)).size;
  await promisify(execFile)(
    ffmpegPath,
    ["-v", "error", "-i", output, "-f", "null", "-"],
    { windowsHide: true, timeout: 180000, maxBuffer: 65536 },
  );
  report.fullDecode = true;
  const metadata = await promisify(execFile)(
    ffmpegPath,
    ["-hide_banner", "-i", output],
    { windowsHide: true, maxBuffer: 65536 },
  ).catch((error) => error);
  const details = String(metadata.stderr);
  const dimensions = /Video:[^\n]*? (\d{2,5})x(\d{2,5})/.exec(details);
  const time = /Duration: (\d+):(\d+):(\d+(?:\.\d+)?)/.exec(details);
  report.media = {
    width: Number(dimensions?.[1]),
    height: Number(dimensions?.[2]),
    duration: time
      ? Number(time[1]) * 3600 + Number(time[2]) * 60 + Number(time[3])
      : null,
    audio: /Audio:/.test(details),
  };
  if (report.media.height !== report.quality || !report.media.audio)
    throw new Error(
      "The downloaded file does not contain the selected quality and audio.",
    );
  if (
    report.interruptionInjected &&
    (!report.refreshedJob ||
      report.resolveRequests !== 2 ||
      !report.selectedAfterDownload.includes(" · 720p · "))
  )
    throw new Error("Recovery changed quality or failed to refresh the job.");
  report.status = "PASS";
} catch (e) {
  report.status = "FAIL";
  report.error = e.message;
} finally {
  await page
    .screenshot({ path: `audit/screenshots/${prefix}.png`, fullPage: true })
    .catch(() => {});
  await browser.close();
  await fs.writeFile(`audit/${prefix}.json`, JSON.stringify(report, null, 2));
}
console.log(JSON.stringify(report, null, 2));
if (report.status !== "PASS") process.exitCode = 1;
