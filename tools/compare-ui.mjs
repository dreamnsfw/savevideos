import { chromium } from "playwright";
import fs from "node:fs/promises";
import crypto from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
const exec = promisify(execFile);
const rea =
  process.env.REA_LAUNCHER ||
  "C:/Users/rochdi/AppData/Local/npm-cache/_npx/a1722018f28f9df2/node_modules/rea-agents/scripts/rea.mjs";
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH ||
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
const context = await browser.newContext({ deviceScaleFactor: 1 });
const ref = await context.newPage(),
  local = await context.newPage();
const report = {
  timestamp: new Date().toISOString(),
  browser: browser.version(),
  deviceScaleFactor: 1,
  zoom: 1,
  masking: "none",
  comparisons: [],
};
let templates = [
  ["home", "/", "/19wr/"],
  ["service-youtube", "/youtube-video-downloader/", "/1-youtube-video-downloader-22wW/"],
  ["service-facebook", "/facebook-video-downloader/", "/9-how-to-download-facebook-video-8GJ.html"],
  ["how-to", "/how-to/", "/100-how-to-1QT.html"],
  ["terms", "/terms/", "/1/terms.html"],
  ["privacy", "/privacy-policy/", "/3tZ/privacy-policy.html"],
  ["converter", "/mp4-to-mp3/", "/108-mp4-to-mp3.html"],
  ["install", "/browser-downloader/", "/1OD/user.php"],
  ["faq", "/faq/", "/1/faq.php"],
  ["contact", "/contact/", "/1/contact.php"],
];
if (process.env.COMPARE_TEMPLATES) {
  const selected = process.env.COMPARE_TEMPLATES.split(",");
  templates = templates.filter(([name]) => selected.includes(name));
  try {
    const previous = JSON.parse(
      await fs.readFile("audit/comparisons/results.json", "utf8"),
    );
    report.comparisons = previous.comparisons.filter(
      (row) => !selected.includes(row.template),
    );
  } catch {}
}
await fs.mkdir("audit/comparisons", { recursive: true });
const artifact = async (filename) => {
  const b = await fs.readFile(filename);
  return {
    sha256: crypto.createHash("sha256").update(b).digest("hex"),
    bytes: b.length,
    media_type: "image/png",
    data_base64: b.toString("base64"),
  };
};
for (const [name, route, referencePath] of templates) {
  let refReady = false;
  try {
    await ref.goto("https://en1.savefrom.net" + referencePath, {
      waitUntil: "domcontentloaded",
      timeout: 45000,
    });
    await ref.waitForTimeout(1200);
    await ref.evaluate(() => document.fonts.ready);
    refReady = true;
  } catch (e) {
    report.comparisons.push({
      template: name,
      route,
      status: "BLOCKED",
      error: e.message,
    });
  }
  await local.goto("http://127.0.0.1:3000" + route, {
    waitUntil: "networkidle",
  });
  await local.evaluate(() => document.fonts.ready);
  for (const [width, height] of [
    [1440, 900],
    [768, 1024],
    [390, 844],
  ]) {
    await Promise.all([
      ref.setViewportSize({ width, height }),
      local.setViewportSize({ width, height }),
    ]);
    await ref.waitForTimeout(250);
    const before = `audit/screenshots/pair-${name}-${width}-reference.png`,
      after = `audit/screenshots/pair-${name}-${width}-local.png`;
    await local.screenshot({ path: after });
    if (!refReady) continue;
    await ref.screenshot({ path: before });
    const row = {
      template: name,
      route,
      width,
      height,
      reference: before,
      local: after,
      status: "DIFFERENT",
      reason:
        name === "home"
          ? "Trust claims replaced; independent support disclosure and secondary content differ."
          : "Reference template content and functionality not fully reconstructed; local availability is explicit.",
    };
    if (name === "home") {
      const beforeJson = `audit/comparisons/home-${width}-before.json`,
        afterJson = `audit/comparisons/home-${width}-after.json`;
      await fs.writeFile(beforeJson, JSON.stringify(await artifact(before)));
      await fs.writeFile(afterJson, JSON.stringify(await artifact(after)));
      try {
        const { stdout } = await exec(
          process.execPath,
          [
            rea,
            "compare-web-screenshots",
            beforeJson,
            afterJson,
            "--channel-threshold",
            "8",
            "--format",
            "json",
          ],
          { timeout: 30000, maxBuffer: 4 * 1024 * 1024 },
        );
        const evidence = JSON.parse(stdout);
        await fs.writeFile(
          `audit/comparisons/home-${width}-rea.json`,
          JSON.stringify(evidence, null, 2),
        );
        row.reaEvidence = evidence.evidence_id;
        row.diff = evidence.normalized_result;
      } catch (e) {
        row.comparisonError = e.message;
      }
    }
    report.comparisons.push(row);
  }
  console.log("Compared", name);
  await fs.writeFile(
    "audit/comparisons/results.json",
    JSON.stringify(report, null, 2),
  );
}
await browser.close();
console.log("Saved comparisons for", report.comparisons.length, "viewports");
