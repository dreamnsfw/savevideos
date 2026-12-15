import { chromium } from "playwright";
import fs from "node:fs/promises";
const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
const report = { timestamp: new Date().toISOString(), runs: [], errors: [] };
try {
  const page = await browser.newPage();
  page.on("pageerror", (e) => report.errors.push(e.message));
  for (let run = 1; run <= 3; run++) {
    await page.goto("http://127.0.0.1:3000/");
    await page
      .locator("#video-url")
      .fill("https://www.youtube.com/watch?v=nDLn8s0nlrE");
    const pending = page.waitForResponse(
      (r) =>
        r.url().endsWith("/api/resolve") && r.request().method() === "POST",
      { timeout: 120000 },
    );
    await page.locator("#submit-button").click();
    const response = await pending;
    await page.waitForFunction(
      () => !document.querySelector("#submit-button").disabled,
      {},
      { timeout: 120000 },
    );
    const data = await response.json();
    const formats = await page
      .locator("#format-select option")
      .allTextContents();
    report.runs.push({
      run,
      status: response.status(),
      message: await page.locator("#status").innerText(),
      formats,
      duration: data.duration,
      thumbnail: await page.locator(".result-thumbnail").count(),
      passed:
        response.ok() &&
        formats.some((f) => f.startsWith("Audio · MP3")) &&
        formats.some((f) => f.includes("360p")) &&
        formats
          .filter((f) => f.includes("MP4"))
          .every((f) => Number(/(\d+)p/.exec(f)?.[1]) >= 300),
    });
  }
  await page.screenshot({
    path: "audit/screenshots/resolve-fixed.png",
    fullPage: true,
  });
} finally {
  await browser.close();
  await fs.writeFile(
    "audit/resolve-retry-results.json",
    JSON.stringify(report, null, 2),
  );
}
console.log(JSON.stringify(report, null, 2));
if (
  report.runs.length !== 3 ||
  report.runs.some((r) => !r.passed) ||
  report.errors.length
)
  process.exitCode = 1;
