import { chromium } from "playwright";
import fs from "node:fs/promises";
import { routes } from "../server/views.js";
import { pageOperation } from "../server/capabilities.js";
const base = "http://127.0.0.1:3000";
const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
const page = await browser.newPage({ acceptDownloads: true });
const report = { timestamp: new Date().toISOString(), pages: [], errors: [] };
page.on("pageerror", (e) => report.errors.push(e.message));
try {
  for (const path of ["/", ...routes.keys()]) {
    const response = await page.goto(base + path);
    const links = await page
      .locator("a[href]")
      .evaluateAll((nodes) =>
        nodes
          .map((n) => n.getAttribute("href"))
          .filter((h) => h.startsWith("/") && !h.startsWith("/api/")),
      );
    const broken = [];
    for (const href of new Set(links)) {
      const r = await page.request.get(base + href);
      if (r.status() >= 400) broken.push(href);
    }
    const operations = await page.evaluate(
      () => document.querySelector("#download-form")?.dataset.operation || null,
    );
    const widths = [];
    for (const width of [1440, 768, 390]) {
      await page.setViewportSize({ width, height: 900 });
      widths.push({
        width,
        overflow: await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth + 1,
        ),
      });
    }
    const actions = {};
    await page.locator("#menu-toggle").click();
    actions.menu =
      (await page.locator("#menu-toggle").getAttribute("aria-expanded")) ===
      "true";
    await page.locator("#menu-toggle").click();
    if (operations) {
      await page.locator("#submit-button").click();
      actions.emptyValidation =
        (await page.locator("#video-url").getAttribute("aria-invalid")) ===
        "true";
      await page.locator("#video-url").fill("http://invalid.example");
      await page.locator("#submit-button").click();
      actions.httpsValidation = (
        await page.locator("#status").innerText()
      ).includes("HTTPS");
      await page.locator("#clear-button").click();
      actions.clear =
        (await page.locator("#video-url").inputValue()) === "" &&
        (await page.locator("#status").innerText()) === "";
    }
    report.pages.push({
      path,
      status: response.status(),
      h1: await page.locator("h1").count(),
      operation: operations,
      expected: pageOperation(path),
      broken,
      widths,
      actions,
    });
  }
  await page.goto(base + "/114-youtube-subtitles-download.html");
  await page
    .locator("#video-url")
    .fill("https://www.youtube.com/watch?v=nDLn8s0nlrE");
  await page.locator("#submit-button").click();
  await page.waitForFunction(
    () => !document.querySelector("#submit-button").disabled,
    {},
    { timeout: 120000 },
  );
  report.captions = {
    status: await page.locator("#status").innerText(),
    languages: await page.locator("#language-select option").allTextContents(),
  };
  if (report.captions.languages.length) {
    const arabic = await page
      .locator("#language-select option")
      .evaluateAll(
        (options) => options.find((o) => o.value.startsWith("ar-orig"))?.value,
      );
    if (arabic) await page.locator("#language-select").selectOption(arabic);
    report.captions.formats = await page
      .locator("#format-select option")
      .allTextContents();
    await page.screenshot({
      path: "audit/screenshots/subtitles-fixed.png",
      fullPage: true,
    });
    report.captions.downloads = [];
    for (const extension of ["srt", "vtt", "txt"]) {
      await page
        .locator("#format-select")
        .selectOption({ label: extension.toUpperCase() });
      const pending = page
        .waitForEvent("download", { timeout: 45000 })
        .catch(() => null);
      await page.locator("#result .download-link").click();
      const download = await pending;
      if (download) {
        const file = `audit/downloads/captions-user.${extension}`;
        await download.saveAs(file);
        const text = await fs.readFile(file, "utf8");
        report.captions.downloads.push({
          extension,
          filename: download.suggestedFilename(),
          failure: await download.failure(),
          bytes: Buffer.byteLength(text),
          valid:
            extension === "srt"
              ? /00:\d\d:\d\d,\d{3} -->/.test(text)
              : extension === "vtt"
                ? text.startsWith("WEBVTT")
                : text.length > 100 && !text.includes("-->"),
          arabic: /[\u0600-\u06ff]/.test(text),
        });
      } else
        report.captions.downloads.push({
          extension,
          error: await page.locator("#status").innerText(),
        });
    }
    await page.route("**/api/download/**", (route) =>
      route.fulfill({
        status: 404,
        contentType: "application/json",
        body: JSON.stringify({
          error: {
            message: "This download has expired. Submit the link again.",
          },
        }),
      }),
    );
    await page.locator("#result .download-link").click();
    await page.waitForFunction(
      () => document.querySelector("#status").dataset.state === "error",
    );
    report.captions.expiryHandled =
      page.url().endsWith("/114-youtube-subtitles-download.html") &&
      (await page.locator("#status").innerText()).includes("expired");
    await page.unroute("**/api/download/**");
  }
  await page.goto(base + "/113-youtube-transcript.html");
  await page
    .locator("#video-url")
    .fill("https://www.youtube.com/watch?v=nDLn8s0nlrE");
  await page.locator("#submit-button").click();
  await page.waitForFunction(
    () => !document.querySelector("#submit-button").disabled,
    {},
    { timeout: 120000 },
  );
  report.transcript = {
    status: await page.locator("#status").innerText(),
    formats: await page.locator("#format-select option").allTextContents(),
  };
  if (report.transcript.formats.length) {
    await page
      .getByRole("button", { name: "View transcript", exact: true })
      .click();
    await page.locator("textarea").waitFor({ timeout: 45000 });
    report.transcript.previewCharacters = (
      await page.locator("textarea").inputValue()
    ).length;
    await page
      .context()
      .grantPermissions(["clipboard-read", "clipboard-write"], {
        origin: base,
      });
    await page
      .getByRole("button", { name: "Copy transcript", exact: true })
      .click();
    await page.waitForFunction(
      () =>
        document.querySelector("#status").textContent === "Transcript copied.",
    );
    const clipboardText = await page.evaluate(() =>
      navigator.clipboard.readText(),
    );
    report.transcript.copy =
      clipboardText.replace(/\r\n/g, "\n") ===
      (await page.locator("textarea").inputValue()).replace(/\r\n/g, "\n");
    await page.screenshot({
      path: "audit/screenshots/transcript-fixed.png",
      fullPage: true,
    });
  }
} finally {
  await browser.close();
  await fs.writeFile(
    "audit/page-functions-results.json",
    JSON.stringify(report, null, 2),
  );
}
const failed = report.pages.filter(
  (p) =>
    p.status !== 200 ||
    p.h1 !== 1 ||
    p.broken.length ||
    Object.values(p.actions).some((v) => !v) ||
    p.widths.some((w) => w.overflow),
);
console.log(
  JSON.stringify(
    {
      pages: report.pages.length,
      failed,
      errors: report.errors,
      captions: report.captions,
      transcript: report.transcript,
    },
    null,
    2,
  ),
);
if (
  failed.length ||
  report.errors.length ||
  !report.captions?.downloads?.every(
    (d) => d.valid && d.arabic && !d.failure,
  ) ||
  !report.captions.expiryHandled ||
  !report.transcript?.copy
)
  process.exitCode = 1;
