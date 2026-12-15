import { chromium } from "playwright";
import fs from "node:fs/promises";
import crypto from "node:crypto";
const browser = await chromium.connectOverCDP("http://127.0.0.1:9222");
const context = browser.contexts()[0];
const page = await context.newPage();
const initial = JSON.parse(
  await fs.readFile("audit/raw/page-details.json", "utf8"),
);
const urls = [
  ...new Set(
    initial.links
      .map((x) => x.href)
      .filter((x) => {
        const u = new URL(x);
        return u.hostname === "en1.savefrom.net" && u.pathname !== "/19wr/";
      }),
  ),
];
await fs.mkdir("audit/raw/routes", { recursive: true });
const results = [];
for (const url of [
  ...urls,
  "https://en1.savefrom.net/robots.txt",
  "https://en1.savefrom.net/sitemap.xml",
  "https://en1.savefrom.net/rea-audit-missing-page-20261022",
]) {
  try {
    const res = await context.request.get(url, {
      timeout: 18000,
      maxRedirects: 5,
    });
    const html = await res.text();
    const key = crypto
      .createHash("sha256")
      .update(url)
      .digest("hex")
      .slice(0, 12);
    await fs.writeFile(`audit/raw/routes/${key}.html`, html);
    const info = await page.evaluate((html) => {
      const d = new DOMParser().parseFromString(html, "text/html");
      return {
        title: d.title,
        heading: d.querySelector("h1")?.textContent?.trim(),
        description: d.querySelector("meta[name=description]")?.content,
        headings: [...d.querySelectorAll("h1,h2,h3")].map((x) => ({
          tag: x.tagName,
          text: x.textContent.trim(),
        })),
        canonical: d.querySelector("link[rel=canonical]")?.href,
        form: !!d.querySelector("#sf_form"),
        scripts: [...d.querySelectorAll("script[src]")].map((x) =>
          x.getAttribute("src"),
        ),
      };
    }, html);
    results.push({
      url,
      finalUrl: res.url(),
      status: res.status(),
      file: `audit/raw/routes/${key}.html`,
      ...info,
    });
    console.log(res.status(), url);
  } catch (e) {
    results.push({ url, status: "BLOCKED", error: e.message });
    console.log("BLOCKED", url);
  }
  await fs.writeFile(
    "audit/raw/route-inspections.json",
    JSON.stringify(results, null, 2),
  );
}
await page.close();
await browser.close();
