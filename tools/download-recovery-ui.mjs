// Fault injection with mocked APIs. The real 720p download has a separate test.
import { chromium } from "playwright";
import fs from "node:fs/promises";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
const report = {
  timestamp: new Date().toISOString(),
  mockedApi: true,
  tests: [],
};
try {
  for (const scenario of [
    "expired",
    "network-twice",
    "quality-missing",
    "audio-language-changed",
    "source-input-edited",
    "cancel-refresh",
  ]) {
    const page = await browser.newPage({ acceptDownloads: true });
    let resolves = 0,
      downloads = 0,
      refreshStarted,
      saved;
    const refreshReady = new Promise((resolve) => {
      refreshStarted = resolve;
    });
    const source = "https://www.youtube.com/watch?v=aaaaaaaaaaa",
      payloads = [];
    const audio = scenario === "audio-language-changed";
    const format = {
      id: "old-format",
      requiresProcessing: true,
      label: audio
        ? "Audio · MP3 · Arabic (original)"
        : "MP4 · 720p · Video + audio",
      extension: audio ? "mp3" : "mp4",
      mime: audio ? "audio/mpeg" : "video/mp4",
      ...(audio ? { language: "ar" } : { height: 720 }),
    };
    await page.route("**/api/resolve", async (route) => {
      resolves++;
      payloads.push(route.request().postDataJSON().url);
      if (resolves > 1 && scenario === "cancel-refresh") {
        refreshStarted();
        await new Promise((resolve) => setTimeout(resolve, 500));
      }
      const fresh = { ...format, id: "new-format" };
      if (resolves > 1 && scenario === "quality-missing") {
        fresh.height = 480;
        fresh.label = "MP4 · 480p · Video + audio";
      }
      if (resolves > 1 && audio) {
        fresh.language = "en";
        fresh.label = "Audio · MP3 · English";
      }
      await route
        .fulfill({
          json: {
            id: (resolves === 1 ? "a" : "b").repeat(64),
            title: "Mock fixture",
            source: "YouTube",
            duration: 2,
            expiresAt: new Date(Date.now() + 300000).toISOString(),
            formats: [resolves === 1 ? format : fresh],
          },
        })
        .catch(() => {});
    });
    await page.route("**/api/download/**", async (route) => {
      downloads++;
      if (scenario === "network-twice") return route.abort("connectionreset");
      if (downloads === 1)
        return route.fulfill({
          status: 404,
          json: { error: { message: "This download has expired." } },
        });
      return route.fulfill({
        contentType: format.mime,
        body: Buffer.from("Mock bytes for browser recovery workflow only"),
      });
    });
    page.on("download", (d) => {
      saved = d;
    });
    try {
      await page.goto("http://127.0.0.1:3000/");
      await page.locator("#video-url").fill(source);
      await page.locator("#submit-button").click();
      await page.locator("#result:not([hidden])").waitFor();
      if (scenario === "source-input-edited") {
        await page
          .locator("#video-url")
          .fill("https://www.youtube.com/watch?v=bbbbbbbbbbb");
        assert.equal(await page.locator("#result").isHidden(), true);
        assert.equal(downloads, 0);
        report.tests.push({ scenario, status: "PASS", resolves, downloads });
        continue;
      }
      await page.locator("#result .download-link").click();
      if (scenario === "cancel-refresh") {
        await Promise.race([
          refreshReady,
          page.waitForTimeout(5000).then(() => {
            throw new Error("Refresh not started");
          }),
        ]);
        await page.locator("#clear-button").click();
        await page.waitForTimeout(650);
        assert.equal(await page.locator("#result").isHidden(), true);
        assert.equal(downloads, 1);
        assert.equal(await page.locator("#status").innerText(), "");
      } else {
        await page.waitForFunction(
          () => document.querySelector("#status").dataset.state !== "loading",
        );
        const message = await page.locator("#status").innerText();
        assert.equal(resolves, 2);
        if (["quality-missing", "audio-language-changed"].includes(scenario)) {
          assert.match(message, /selected quality is no longer available/);
          assert.equal(downloads, 1);
          assert.equal(saved, undefined);
        } else if (scenario === "network-twice") {
          assert.equal(downloads, 2);
          assert.match(message, /connection was interrupted/i);
          assert.equal(
            await page.getByRole("button", { name: "Retry download" }).count(),
            1,
          );
        } else {
          assert.match(message, /File downloaded/);
          assert.equal(downloads, 2);
          if (!saved) await page.waitForEvent("download", { timeout: 3000 });
          assert.ok(saved);
          assert.equal(payloads[1], source);
          assert.match(
            await page.locator("#format-select option:checked").innerText(),
            /720p/,
          );
        }
      }
      report.tests.push({ scenario, status: "PASS", resolves, downloads });
    } catch (e) {
      report.tests.push({ scenario, status: "FAIL", message: e.message });
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}
await fs.writeFile(
  "audit/download-recovery-ui.json",
  JSON.stringify(report, null, 2),
);
console.log(JSON.stringify(report, null, 2));
if (report.tests.some((x) => x.status !== "PASS")) process.exitCode = 1;
