import { chromium } from "playwright";
import fs from "node:fs/promises";
import crypto from "node:crypto";
const base = process.env.TEST_BASE_URL || "http://127.0.0.1:3000";
const sample =
  "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4";
const report = {
  timestamp: new Date().toISOString(),
  sample,
  tests: [],
  consoleErrors: [],
};
const assert = (name, condition, detail) => {
  report.tests.push({ name, status: condition ? "PASS" : "FAIL", detail });
  if (!condition) console.error("FAIL", name, detail);
};
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH ||
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
  acceptDownloads: true,
});
const page = await context.newPage();
page.on("pageerror", (e) => report.consoleErrors.push(e.message));
await fs.mkdir("audit/screenshots", { recursive: true });
await fs.mkdir("audit/downloads", { recursive: true });
try {
  await page.goto(base, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  assert("home renders one H1", (await page.locator("h1").count()) === 1);
  const missing = [];
  page.on("response", (r) => {
    if (
      r.status() >= 400 &&
      r.url().startsWith(base) &&
      !r.url().includes("/api/")
    )
      missing.push(r.url());
  });
  const sizes = [];
  for (const [width, height] of [
    [1440, 900],
    [768, 1024],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(400);
    await page.screenshot({
      path: `audit/screenshots/local-${width}.png`,
      fullPage: true,
    });
    await page.screenshot({
      path: `audit/screenshots/local-${width}-viewport.png`,
    });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    );
    assert(`no horizontal overflow ${width}`, !overflow);
    sizes.push({
      width,
      height,
      layout: await page.locator("h1").boundingBox(),
    });
  }
  report.sizes = sizes;
  await page.locator("#menu-toggle").click();
  assert(
    "mobile menu opens",
    (await page.locator("#menu-toggle").getAttribute("aria-expanded")) ===
      "true",
  );
  await page.locator("#menu-toggle").click();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator("#submit-button").click();
  await page.waitForTimeout(200);
  assert(
    "empty URL reports error",
    /enter|paste|specif|valid/i.test(await page.locator("#status").innerText()),
  );
  await page.locator("#video-url").fill("not-a-url");
  await page.locator("#submit-button").click();
  await page.waitForTimeout(200);
  assert(
    "invalid URL reports error",
    /valid|https|url/i.test(await page.locator("#status").innerText()),
  );
  await page.locator("#video-url").fill("https://127.0.0.1/private");
  await page.locator("#submit-button").click();
  await page.waitForTimeout(800);
  assert(
    "private URL rejected",
    /not enabled|not supported|unsafe|IP address/i.test(
      await page.locator("#status").innerText(),
    ),
  );
  await page.locator("#video-url").fill(sample);
  await page.locator("#video-url").press("Enter");
  await page.waitForFunction(
    () => !document.querySelector("#submit-button").disabled,
    {},
    { timeout: 40000 },
  );
  const result = page.locator("#result");
  const visible = await result.isVisible();
  assert(
    "live external resolution",
    visible,
    await page.locator("#status").innerText(),
  );
  if (visible) {
    await page.screenshot({ path: "audit/screenshots/local-result.png" });
    const link = result.locator('a[href^="/api/download/"]');
    assert(
      "only real original format",
      (await result.locator("select option").count()) === 1,
    );
    const [download] = await Promise.all([
      page.waitForEvent("download", { timeout: 40000 }),
      link.click(),
    ]);
    const destination = "audit/downloads/flower.mp4";
    await download.saveAs(destination);
    const error = await download.failure();
    assert("browser download succeeds", !error, error);
    const bytes = await fs.readFile(destination);
    assert("MP4 signature", bytes.subarray(4, 8).toString() === "ftyp");
    assert("download has real payload", bytes.length > 10000, {
      bytes: bytes.length,
    });
    report.file = {
      path: destination,
      bytes: bytes.length,
      sha256: crypto.createHash("sha256").update(bytes).digest("hex"),
    };
    const tab = await context.newPage();
    await tab.goto(base);
    await tab.bringToFront();
    const buffer = bytes.toString("base64");
    const metadata = await tab.evaluate(async (data) => {
      const v = document.createElement("video");
      v.muted = true;
      const b = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
      const url = URL.createObjectURL(new Blob([b], { type: "video/mp4" }));
      v.src = url;
      document.body.append(v);
      try {
        await new Promise((resolve, reject) => {
          v.onloadedmetadata = resolve;
          v.onerror = () => reject(new Error("Decoder error"));
          setTimeout(() => reject(new Error("Decoder timeout")), 10000);
        });
        await v.play();
        await new Promise((resolve, reject) => {
          const timer = setTimeout(
            () => reject(new Error("Playback did not advance")),
            10000,
          );
          v.ontimeupdate = () => {
            if (v.currentTime > 0.1) {
              clearTimeout(timer);
              resolve();
            }
          };
        });
        return {
          duration: v.duration,
          width: v.videoWidth,
          height: v.videoHeight,
          played: v.currentTime > 0,
        };
      } finally {
        v.pause();
        URL.revokeObjectURL(url);
      }
    }, buffer);
    report.file.decoded = metadata;
    assert(
      "download decodes and plays",
      metadata.duration > 0 && metadata.width > 0 && metadata.played,
      metadata,
    );
    await tab.close();
    // Job URL is bound to the submitting session, even if the opaque identifier leaks.
    const outsider = await browser.newContext();
    const outside = await outsider.request.get(
      base + (await link.getAttribute("href")),
    );
    assert("job isolated from other sessions", outside.status() === 404);
    await outsider.close();
  }
  const forbidden = await context.request.post(base + "/api/resolve", {
    headers: { origin: "https://untrusted.example" },
    data: { url: sample },
  });
  assert("cross-origin API rejected", forbidden.status() === 403);
  const paths = [
    "/1-youtube-video-downloader-22wW/",
    "/9-how-to-download-facebook-video-8GJ.html",
    "/15xA/download-from-instagram",
    "/100-how-to-1QT.html",
    "/1/terms.html",
    "/3tZ/privacy-policy.html",
    "/107-convert-to-mp4.html",
    "/1OD/user.php",
  ];
  for (const route of paths) {
    const response = await page.goto(base + route, {
      waitUntil: "networkidle",
    });
    assert(
      `deep route ${route}`,
      response.status() === 200 && (await page.locator("h1").count()) === 1,
    );
  }
  const notFound = await page.goto(base + "/missing-page");
  assert("unknown route is HTTP 404", notFound.status() === 404);
  assert(
    "no missing local assets",
    missing.length === 1 && missing[0] === base + "/missing-page",
    missing,
  );
  assert(
    "no page JavaScript errors",
    report.consoleErrors.length === 0,
    report.consoleErrors,
  );
} catch (e) {
  report.tests.push({ name: "E2E execution", status: "FAIL", detail: e.stack });
  console.error(e);
} finally {
  await browser.close();
  await fs.writeFile("audit/e2e-results.json", JSON.stringify(report, null, 2));
}
console.log(JSON.stringify(report, null, 2));
if (report.tests.some((t) => t.status === "FAIL")) process.exitCode = 1;
