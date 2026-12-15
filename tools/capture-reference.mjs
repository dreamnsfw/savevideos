import { chromium } from "playwright";
import fs from "node:fs/promises";
import path from "node:path";
const root = process.cwd();
await fs.mkdir("audit/screenshots", { recursive: true });
await fs.mkdir("audit/raw/assets", { recursive: true });
const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
  args: [
    "--remote-debugging-port=9222",
    "--remote-debugging-address=127.0.0.1",
  ],
});
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
  acceptDownloads: false,
});
const page = await context.newPage();
const requests = [],
  errors = [],
  assets = [],
  saves = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("response", (res) => {
  const url = res.url(),
    req = res.request();
  requests.push({
    url,
    method: req.method(),
    status: res.status(),
    type: req.resourceType(),
    headers: Object.fromEntries(
      Object.entries(res.headers()).filter(
        ([k]) => !["set-cookie", "cookie", "authorization"].includes(k),
      ),
    ),
  });
  if (
    new URL(url).hostname === "en1.savefrom.net" &&
    ["stylesheet", "font", "image", "script"].includes(req.resourceType())
  ) {
    const filename = path
      .basename(new URL(url).pathname)
      .replace(/[^a-zA-Z0-9._-]/g, "_");
    const filenameSafe = assets.some(
      (a) => a.file === filename && a.url !== url,
    )
      ? `${assets.length}-${filename}`
      : filename;
    assets.push({
      url,
      file: filenameSafe,
      type: req.resourceType(),
      license: "unknown; reference audit only",
    });
    saves.push(
      res
        .body()
        .then((body) => fs.writeFile(`audit/raw/assets/${filenameSafe}`, body))
        .catch(() => {}),
    );
  }
});
try {
  const res = await page.goto("https://en1.savefrom.net/19wr/", {
    waitUntil: "domcontentloaded",
    timeout: 60000,
  });
  await page.waitForTimeout(8000);
  await page.evaluate(() => document.fonts.ready);
  await fs.writeFile("audit/raw/rendered.html", await page.content());
  const details = await page.evaluate(() => ({
    url: location.href,
    title: document.title,
    lang: document.documentElement.lang,
    links: [...document.querySelectorAll("a[href]")].map((a) => ({
      text: a.textContent.trim(),
      href: a.href,
    })),
    headings: [...document.querySelectorAll("h1,h2,h3,h4,h5,h6")].map((x) => ({
      tag: x.tagName,
      text: x.textContent.trim(),
    })),
    metadata: [...document.head.querySelectorAll("meta,link")].map(
      (x) => x.outerHTML,
    ),
    styles: [
      "body",
      ".header",
      ".page-width-inner",
      ".main-block",
      ".form-block",
      "#sf_url",
      "#sf_submit",
      "h1",
      "h2",
      ".supported-services",
    ].map((s) => {
      const e = document.querySelector(s);
      if (!e) return { selector: s };
      const c = getComputedStyle(e),
        r = e.getBoundingClientRect();
      return {
        selector: s,
        rect: { x: r.x, y: r.y, width: r.width, height: r.height },
        font: c.font,
        fontFamily: c.fontFamily,
        color: c.color,
        background: c.backgroundColor,
        padding: c.padding,
        margin: c.margin,
        border: c.border,
        borderRadius: c.borderRadius,
      };
    }),
  }));
  await fs.writeFile(
    "audit/raw/page-details.json",
    JSON.stringify(
      {
        timestamp: new Date().toISOString(),
        status: res.status(),
        browser: browser.version(),
        ...details,
      },
      null,
      2,
    ),
  );
  for (const [width, height] of [
    [1440, 900],
    [768, 1024],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(700);
    await page.screenshot({
      path: `audit/screenshots/reference-${width}.png`,
      fullPage: true,
    });
    await page.screenshot({
      path: `audit/screenshots/reference-${width}-viewport.png`,
    });
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator("#sf_submit").click();
  await page.waitForTimeout(1000);
  await page.screenshot({ path: "audit/screenshots/reference-empty.png" });
  await fs.writeFile(
    "audit/raw/empty-state.txt",
    await page.locator("body").innerText(),
  );
  await page.locator("#sf_url").fill("not-a-url");
  await page.locator("#sf_submit").click();
  await page.waitForTimeout(1000);
  await page.screenshot({ path: "audit/screenshots/reference-invalid.png" });
  await fs.writeFile(
    "audit/raw/invalid-state.txt",
    await page.locator("body").innerText(),
  );
  await page.locator("#sf_url").fill("https://example.com/");
  await page.locator("#sf_submit").click();
  await page.waitForTimeout(6000);
  await fs.writeFile(
    "audit/raw/unsupported-state.txt",
    await page.locator("body").innerText(),
  );
  await page.screenshot({
    path: "audit/screenshots/reference-unsupported.png",
  });
} catch (e) {
  errors.push(e.stack);
  console.error(e.message);
}
await Promise.allSettled(saves);
await fs.writeFile("audit/raw/network.json", JSON.stringify(requests, null, 2));
await fs.writeFile("audit/raw/assets.json", JSON.stringify(assets, null, 2));
await fs.writeFile(
  "audit/raw/browser-errors.json",
  JSON.stringify(errors, null, 2),
);
console.log(
  JSON.stringify({
    cdp: "http://127.0.0.1:9222",
    requests: requests.length,
    assets: assets.length,
    errors,
  }),
);
console.log(
  "Browser retained for REA. Stop this process after evidence capture.",
);
setInterval(() => {}, 60000);
