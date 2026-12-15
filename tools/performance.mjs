import { chromium } from "playwright";
import fs from "node:fs/promises";
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH ||
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
const report = {
  timestamp: new Date().toISOString(),
  browser: browser.version(),
  viewport: { width: 1440, height: 900 },
  network: "unthrottled",
  cpu: "unthrottled",
  type: "lab-only; three fresh contexts; no field INP",
  runs: [],
};
for (const [name, url] of [
  ["reference", "https://en1.savefrom.net/19wr/"],
  ["local", "http://127.0.0.1:3000/"],
]) {
  for (let run = 1; run <= 3; run++) {
    const context = await browser.newContext({
      viewport: report.viewport,
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();
    await page.addInitScript(() => {
      window.lab = { lcp: null, cls: 0 };
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) window.lab.lcp = e.startTime;
      }).observe({ type: "largest-contentful-paint", buffered: true });
      new PerformanceObserver((list) => {
        for (const e of list.getEntries())
          if (!e.hadRecentInput) window.lab.cls += e.value;
      }).observe({ type: "layout-shift", buffered: true });
    });
    try {
      await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 });
      await page.waitForTimeout(3000);
      const data = await page.evaluate(() => {
        const n = performance.getEntriesByType("navigation")[0],
          r = performance.getEntriesByType("resource");
        return {
          url: location.href,
          lcpMs: window.lab.lcp,
          cls: window.lab.cls,
          ttfbMs: n.responseStart - n.startTime,
          domContentLoadedMs: n.domContentLoadedEventEnd,
          resources: r.length,
          observedTransferBytes: r.reduce((s, x) => s + x.transferSize, 0),
          zeroTransferResources: r.filter((x) => x.transferSize === 0).length,
        };
      });
      report.runs.push({ name, run, status: "PASS", ...data });
    } catch (e) {
      report.runs.push({ name, run, status: "BLOCKED", error: e.message });
    } finally {
      await context.close();
    }
  }
}
await browser.close();
await fs.writeFile(
  "audit/lab-performance.json",
  JSON.stringify(report, null, 2),
);
console.log(JSON.stringify(report, null, 2));
