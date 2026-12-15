import { chromium } from "playwright";
import fs from "node:fs/promises";
import { createEgressProxy } from "../server/egress-proxy.js";
import { parseTikTokState } from "../server/tiktok.js";
import { detectMediaType } from "../server/media.js";
const sample =
  "https://www.tiktok.com/@islam_baraa11/video/7689546577026829589";
const proxy = await createEgressProxy({
  allowedHosts: ["www.tiktok.com", "tiktok.com"],
  allowedSuffixes: ["tiktok.com", "tiktokcdn.com"],
  timeoutMs: 45000,
  maxBytes: 16 * 1024 * 1024,
  maxConnections: 4,
});
const p = new URL(proxy.url);
let browser;
const report = {
  timestamp: new Date().toISOString(),
  sample,
  method:
    "Ordinary anchor navigation in the same anonymous browser context; no login, challenge solving or fabricated identity",
};
try {
  browser = await chromium.launch({
    executablePath:
      process.env.CHROME_PATH ||
      "C:/Program Files/Google/Chrome/Application/chrome.exe",
    headless: true,
    args: ["--disable-quic"],
    proxy: {
      server: `http://${p.hostname}:${p.port}`,
      username: p.username,
      password: p.password,
      bypass: "<-loopback>",
    },
  });
  const context = await browser.newContext({
    javaScriptEnabled: false,
    acceptDownloads: true,
  });
  const page = await context.newPage();
  let mediaUrl;
  await context.route("**/*", (route) => {
    const r = route.request(),
      u = new URL(r.url());
    if (
      r.isNavigationRequest() &&
      r.frame() === page.mainFrame() &&
      r.method() === "GET" &&
      u.protocol === "https:" &&
      (["www.tiktok.com", "tiktok.com"].includes(u.hostname) ||
        r.url() === mediaUrl)
    )
      return route.continue();
    return route.abort();
  });
  const response = await page.goto(sample, {
    waitUntil: "domcontentloaded",
    timeout: 30000,
  });
  report.pageStatus = response.status();
  const data = JSON.parse(
    await page.locator("#__UNIVERSAL_DATA_FOR_REHYDRATION__").textContent(),
  );
  const media = parseTikTokState(data, "7689546577026829589", 104857600);
  mediaUrl = media.formats[0].url;
  const cdp = await context.newCDPSession(page);
  await cdp.send("Fetch.enable", {
    patterns: [{ urlPattern: "*", requestStage: "Response" }],
  });
  report.method =
    "Ordinary same-page anchor navigation, consuming its real browser response as a bounded stream; anonymous context only";
  const collected = new Promise((resolve, reject) =>
    cdp.on("Fetch.requestPaused", async (event) => {
      try {
        if (event.request.url !== mediaUrl) {
          await cdp.send("Fetch.continueRequest", {
            requestId: event.requestId,
          });
          return;
        }
        report.mediaStatus = event.responseStatusCode;
        if (event.responseStatusCode !== 200)
          throw new Error("Media response was not200");
        const { stream } = await cdp.send("Fetch.takeResponseBodyAsStream", {
          requestId: event.requestId,
        });
        const chunks = [];
        let count = 0;
        try {
          for (;;) {
            const part = await cdp.send("IO.read", {
              handle: stream,
              size: 65536,
            });
            const b = Buffer.from(
              part.data,
              part.base64Encoded ? "base64" : "utf8",
            );
            count += b.length;
            if (count > 16 * 1024 * 1024) throw new Error("Size limit");
            chunks.push(b);
            if (part.eof) break;
          }
        } finally {
          await cdp.send("IO.close", { handle: stream });
          await cdp
            .send("Fetch.failRequest", {
              requestId: event.requestId,
              errorReason: "Aborted",
            })
            .catch(() => {});
        }
        resolve(Buffer.concat(chunks));
      } catch (e) {
        reject(e);
      }
    }),
  );
  await page.evaluate((url) => {
    const a = document.createElement("a");
    a.id = "probe-link";
    a.href = url;
    a.textContent = "Download";
    document.body.append(a);
  }, mediaUrl);
  await page.locator("#probe-link").click({ noWaitAfter: true });
  let timer;
  try {
    const bytes = await Promise.race([
      collected,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("Body deadline")), 30000);
      }),
    ]);
    report.bytes = bytes.length;
    report.container = detectMediaType(bytes);
    if (report.container === "mp4")
      await fs.writeFile("audit/downloads/tiktok-browser-probe.mp4", bytes);
  } finally {
    clearTimeout(timer);
  }
} catch (e) {
  report.error = String(e.message)
    .replace(/https?:\/\/\S+/g, "[URL]")
    .replace(/[a-f0-9]{64}/g, "[token]");
} finally {
  await browser?.close();
  await proxy.close();
  await fs.writeFile(
    "audit/tiktok-download-probe.json",
    JSON.stringify(report, null, 2),
  );
}
console.log(JSON.stringify(report, null, 2));
