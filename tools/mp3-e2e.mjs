import { chromium } from "playwright";
import fs from "node:fs/promises";
import crypto from "node:crypto";
const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
const report = { timestamp: new Date().toISOString(), tests: [] };
const dedicatedPage = process.env.TEST_MP3_PAGE === "true";
report.page = dedicatedPage ? "/youtube-music-downloader/" : "/";
const check = (name, ok) =>
  report.tests.push({ name, status: ok ? "PASS" : "FAIL" });
try {
  const page = await browser.newPage({ acceptDownloads: true });
  await page.goto("http://127.0.0.1:3000" + report.page);
  await page
    .locator("#video-url")
    .fill("https://www.youtube.com/watch?v=nDLn8s0nlrE");
  await page.locator("#submit-button").click();
  await page.waitForFunction(
    () => !document.querySelector("#submit-button").disabled,
    {},
    { timeout: 120000 },
  );
  report.formats = await page
    .locator("#format-select option")
    .allTextContents();
  check(
    "no video below 300p",
    report.formats
      .filter((f) => f.includes("MP4"))
      .every((f) => Number(/(\d+)p/.exec(f)?.[1]) >= 300),
  );
  const mp3Label = report.formats.find((f) => f.startsWith("Audio · MP3"));
  if (dedicatedPage) {
    check(
      "dedicated MP3 page offers audio only",
      report.formats.length === 1 && !!mp3Label,
    );
    check(
      "MP3 action is labelled correctly",
      (await page.locator("#submit-button").innerText()) === "Convert to MP3",
    );
  }
  check(
    "MP3 original Arabic choice exists",
    !!mp3Label && mp3Label.includes("Arabic (original)"),
  );
  if (await page.getByRole("radio").count())
    await page.getByRole("radio", { name: mp3Label, exact: true }).check();
  const pending = page.waitForEvent("download", { timeout: 250000 });
  await page.locator("#result .download-link").click();
  const download = await pending;
  const file = "audit/downloads/youtube-user-audio.mp3";
  await download.saveAs(file);
  check(
    "download succeeds with mp3 filename",
    !(await download.failure()) &&
      download.suggestedFilename().endsWith(".mp3"),
  );
  const bytes = await fs.readFile(file);
  report.file = {
    path: file,
    bytes: bytes.length,
    sha256: crypto.createHash("sha256").update(bytes).digest("hex"),
  };
  check(
    "actual MP3 signature",
    bytes.toString("ascii", 0, 3) === "ID3" ||
      (bytes[0] === 255 && (bytes[1] & 224) === 224),
  );
  await page.evaluate(() => {
    const input = document.createElement("input");
    input.type = "file";
    input.id = "qa-audio";
    document.body.append(input);
  });
  await page.locator("#qa-audio").setInputFiles(file);
  report.playback = await page.evaluate(async () => {
    const audio = document.createElement("audio");
    audio.src = URL.createObjectURL(
      document.querySelector("#qa-audio").files[0],
    );
    document.body.append(audio);
    await new Promise((resolve, reject) => {
      audio.onloadedmetadata = resolve;
      audio.onerror = () => reject(new Error("Audio decode failed"));
      setTimeout(() => reject(new Error("Audio deadline")), 15000);
    });
    await audio.play();
    await new Promise((r) => setTimeout(r, 700));
    audio.pause();
    return {
      duration: audio.duration,
      time: audio.currentTime,
      audioBytes: audio.webkitAudioDecodedByteCount || 0,
    };
  });
  check(
    "MP3 decodes and plays complete audio",
    report.playback.duration > 510 && report.playback.time > 0,
  );
} catch (error) {
  report.error = error.message;
  check("MP3 end-to-end execution", false);
} finally {
  await browser.close();
  await fs.writeFile(
    dedicatedPage
      ? "audit/seo/mp3-page-results.json"
      : "audit/mp3-results.json",
    JSON.stringify(report, null, 2),
  );
}
console.log(JSON.stringify(report, null, 2));
if (report.tests.some((t) => t.status === "FAIL")) process.exitCode = 1;
