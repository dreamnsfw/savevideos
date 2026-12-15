import { chromium } from "playwright";
import fs from "node:fs/promises";
const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
const report = { timestamp: new Date().toISOString(), checks: [] };
try {
  const page = await browser.newPage();
  for (const path of [
    "/",
    "/114-youtube-subtitles-download.html",
    "/113-youtube-transcript.html",
  ]) {
    await page.goto("http://127.0.0.1:3000" + path);
    await page
      .locator("#video-url")
      .fill("https://www.youtube.com/watch?v=nDLn8s0nlrE");
    await page.locator("#submit-button").click();
    await page.waitForFunction(
      () => !document.querySelector("#submit-button").disabled,
      {},
      { timeout: 120000 },
    );
    await page.waitForFunction(
      () => {
        const image = document.querySelector(".result-thumbnail");
        return image?.complete && image.naturalWidth > 0;
      },
      {},
      { timeout: 15000 },
    );
    const checks = {
      path,
      image: await page
        .locator(".result-thumbnail")
        .evaluate((i) => ({ width: i.naturalWidth, height: i.naturalHeight })),
      duration: await page.locator(".result-duration").innerText(),
      languages: await page.locator("#language-select option").count(),
      formats: await page.locator("#format-select option").allTextContents(),
      widths: [],
    };
    for (const width of [1440, 768, 390]) {
      await page.setViewportSize({ width, height: 900 });
      checks.widths.push({
        width,
        overflow: await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth + 1,
        ),
      });
    }
    await page.screenshot({
      path: `audit/screenshots/${path.includes("114") ? "subtitles" : "transcript"}-metadata.png`,
      fullPage: true,
    });
    report.checks.push(checks);
  }
} finally {
  await browser.close();
  await fs.writeFile(
    "audit/metadata-results.json",
    JSON.stringify(report, null, 2),
  );
}
console.log(JSON.stringify(report));
if (
  report.checks.length !== 3 ||
  report.checks.some(
    (c) =>
      c.duration !== "Duration: 8:39" ||
      !(c.path === "/"
        ? c.formats.some((f) => f.includes("1080p"))
        : c.languages) ||
      c.widths.some((w) => w.overflow),
  )
)
  process.exitCode = 1;
