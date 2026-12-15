import { chromium } from "playwright";
import fs from "node:fs/promises";
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH ||
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const report = {
  timestamp: new Date().toISOString(),
  scope:
    "Targeted keyboard, labels, references, contrast; not a full WCAG certification",
  tests: [],
};
const check = (name, ok, detail) =>
  report.tests.push({ name, status: ok ? "PASS" : "FAIL", detail });
await page.goto("http://127.0.0.1:3000", { waitUntil: "networkidle" });
await page.keyboard.press("Tab");
check(
  "skip link is first keyboard stop",
  await page
    .locator(".skip-link")
    .evaluate((e) => document.activeElement === e),
);
await page.keyboard.press("Enter");
check(
  "skip link targets main",
  await page.evaluate(() => location.hash === "#main"),
);
check(
  "URL input has an explicit label",
  (await page.locator('label[for="video-url"]').count()) === 1,
);
check(
  "processing announcements use live status",
  (await page.locator("#status").getAttribute("role")) === "status" &&
    (await page.locator("#status").getAttribute("aria-live")) === "polite",
);
await page.locator("#video-url").fill("");
await page.locator("#submit-button").click();
check(
  "invalid input is programmatically marked",
  (await page.locator("#video-url").getAttribute("aria-invalid")) === "true",
);
await page.locator("#video-url").fill("https://example.com/");
check(
  "editing clears old invalid state",
  (await page.locator("#video-url").getAttribute("aria-invalid")) === null,
);
const contrast = await page.evaluate(() => {
  const luminance = (color) => {
    const rgb = (color.match(/[\d.]+/g) || [])
      .slice(0, 3)
      .map(Number)
      .map((v) => {
        v /= 255;
        return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
      });
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  };
  return [
    "#submit-button",
    ".terms a",
    "#tutorial-button",
    ".tutorial>span",
    ".build-note",
  ].map((selector) => {
    const e = document.querySelector(selector),
      style = getComputedStyle(e);
    let parent = e,
      bg = style.backgroundColor;
    while (bg === "rgba(0, 0, 0, 0)" && parent.parentElement) {
      parent = parent.parentElement;
      bg = getComputedStyle(parent).backgroundColor;
    }
    if (bg === "rgba(0, 0, 0, 0)") bg = "rgb(249,249,249)";
    const a = luminance(style.color),
      b = luminance(bg);
    return {
      selector,
      foreground: style.color,
      background: bg,
      ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05),
    };
  });
});
for (const row of contrast)
  check("text contrast " + row.selector, row.ratio >= 4.5, row);
const catalog = JSON.parse(await fs.readFile("server/catalog.json", "utf8"));
for (const route of [
  "/",
  "/100-how-to-1QT.html",
  "/1/terms.html",
  "/1/faq.php",
]) {
  await page.goto("http://127.0.0.1:3000" + route, {
    waitUntil: "domcontentloaded",
  });
  const missing = await page.evaluate(() =>
    [
      ...document.querySelectorAll(
        "[aria-describedby],[aria-labelledby],[aria-controls]",
      ),
    ].flatMap((e) =>
      ["aria-describedby", "aria-labelledby", "aria-controls"].flatMap((a) =>
        (e.getAttribute(a) || "")
          .split(/\s+/)
          .filter((id) => id && !document.getElementById(id))
          .map((id) => ({ attribute: a, id })),
      ),
    ),
  );
  check("ARIA references exist " + route, missing.length === 0, missing);
}
await browser.close();
await fs.writeFile(
  "audit/accessibility-results.json",
  JSON.stringify(report, null, 2),
);
console.log(JSON.stringify(report, null, 2));
if (report.tests.some((t) => t.status === "FAIL")) process.exitCode = 1;
