import { chromium } from "playwright";
import fs from "node:fs/promises";
const sample =
  "https://www.tiktok.com/@islam_baraa11/video/7689546577026829589";
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH ||
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
const context = await browser.newContext({ javaScriptEnabled: false });
const page = await context.newPage();
await context.route("**/*", (route) => {
  const r = route.request(),
    u = new URL(r.url());
  if (
    r.isNavigationRequest() &&
    r.frame() === page.mainFrame() &&
    r.resourceType() === "document" &&
    u.protocol === "https:" &&
    ["www.tiktok.com", "tiktok.com"].includes(u.hostname)
  )
    return route.continue();
  return route.abort();
});
const report = {
  timestamp: new Date().toISOString(),
  sample,
  javascriptEnabled: false,
  nonDocumentRequests: "blocked",
};
try {
  const response = await page.goto(sample, {
    waitUntil: "domcontentloaded",
    timeout: 45000,
  });
  report.status = response.status();
  report.finalUrl = page.url().split("?")[0];
  const text = await page
    .locator("#__UNIVERSAL_DATA_FOR_REHYDRATION__")
    .textContent({ timeout: 5000 });
  const data = JSON.parse(text);
  const scope = data.__DEFAULT_SCOPE__;
  report.scopeKeys = Object.keys(scope || {}).filter((x) =>
    /video|detail|item/i.test(x),
  );
  const detail = scope?.["webapp.video-detail"];
  report.detailKeys = Object.keys(detail || {});
  const item = detail?.itemInfo?.itemStruct;
  report.itemPresent = !!item;
  report.itemKeys = Object.keys(item || {});
  report.videoKeys = Object.keys(item?.video || {});
  if (item) {
    report.item = {
      id: item.id,
      description: item.desc,
      duration: item.video?.duration,
      width: item.video?.width,
      height: item.video?.height,
      videoFields: Object.fromEntries(
        Object.entries(item.video || {})
          .filter(([k, v]) => typeof v === "string" && /^https:/.test(v))
          .map(([k, v]) => [k, { hostname: new URL(v).hostname }]),
      ),
    };
  }
  await fs.mkdir(".runtime", { recursive: true });
  await fs.writeFile(".runtime/tiktok-state.json", JSON.stringify(data));
} catch (e) {
  report.error = e.message;
} finally {
  await browser.close();
  await fs.writeFile(
    "audit/tiktok-state-probe.json",
    JSON.stringify(report, null, 2),
  );
}
console.log(JSON.stringify(report, null, 2));
