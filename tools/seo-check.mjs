import { get } from "node:http";
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import fs from "node:fs/promises";
import { seoPages } from "../server/seo-pages.js";
import { sitemapPaths } from "../server/seo.js";
const report = {
  timestamp: new Date().toISOString(),
  pages: [],
  consoleErrors: [],
  production: [],
};
const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
let production;
try {
  const page = await browser.newPage();
  page.on("pageerror", (e) => report.consoleErrors.push(e.message));
  const local = "http://127.0.0.1:3000",
    seenLinks = new Set();
  for (const profile of seoPages.values()) {
    const response = await page.goto(local + profile.path);
    const info = await page.evaluate(() => {
      const main = document.querySelector("main");
      const links = [...document.querySelectorAll("a[href]")].map((a) =>
        a.getAttribute("href"),
      );
      const missingAnchors = links.filter(
        (h) =>
          h.startsWith("#") &&
          h.length > 1 &&
          !document.getElementById(decodeURIComponent(h.slice(1))),
      );
      const refs = [
        ...document.querySelectorAll(
          "[aria-describedby],[aria-labelledby],[aria-controls]",
        ),
      ].flatMap((e) =>
        ["aria-describedby", "aria-labelledby", "aria-controls"].flatMap((a) =>
          (e.getAttribute(a) || "")
            .split(/\s+/)
            .filter((id) => id && !document.getElementById(id)),
        ),
      );
      return {
        title: document.title,
        description: document.querySelector('meta[name="description"]')
          ?.content,
        canonical: document.querySelector('link[rel="canonical"]')?.href,
        robots: document.querySelector('meta[name="robots"]')?.content,
        h1: document.querySelectorAll("h1").length,
        words: main.innerText.split(/\s+/).length,
        content: document.querySelector(".seo-article")?.innerText,
        links,
        missingAnchors,
        refs,
        schema: JSON.parse(
          document.querySelector('script[type="application/ld+json"]')
            .textContent,
        ),
      };
    });
    const broken = [];
    for (const href of info.links.filter(
      (h) => h.startsWith("/") && !h.startsWith("/api/"),
    )) {
      if (seenLinks.has(href)) continue;
      seenLinks.add(href);
      const u = new URL(href, local),
        r = await page.request.get(u.href);
      if (r.status() >= 400) broken.push(href);
      if (u.hash && !(await r.text()).includes(`id="${u.hash.slice(1)}"`))
        broken.push(href + " (missing anchor)");
    }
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
    if (
      [
        "/",
        "/tiktok-video-downloader/",
        "/youtube-music-downloader/",
        "/youtube-subtitles/",
      ].includes(profile.path)
    ) {
      for (const width of [1440, 390]) {
        await page.setViewportSize({ width, height: 900 });
        await page.screenshot({
          path: `audit/seo/${profile.path === "/" ? "home" : profile.path.includes("tiktok") ? "tiktok" : profile.path.includes("music") ? "mp3" : "subtitles"}-${width}.png`,
          fullPage: true,
        });
      }
    }
    report.pages.push({
      path: profile.path,
      status: response.status(),
      ...info,
      links: undefined,
      schemaTypes: info.schema["@graph"].map((n) => n["@type"]),
      schema: undefined,
      content: undefined,
      broken,
      widths,
      passed:
        response.status() === 200 &&
        info.h1 === 1 &&
        info.robots.startsWith("noindex") &&
        !info.missingAnchors.length &&
        !info.refs.length &&
        !broken.length &&
        widths.every((w) => !w.overflow),
    });
  }
  // A separate local process simulates production config; no public deployment occurs.
  production = spawn(process.execPath, ["server/index.js"], {
    env: {
      ...process.env,
      PORT: "3001",
      PUBLIC_ORIGIN: "https://www.savevideos.us",
      INDEXABLE: "true",
    },
    windowsHide: true,
    stdio: ["ignore", "pipe", "pipe"],
  });
  await Promise.race([
    once(production.stdout, "data"),
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error("QA server startup deadline")), 10000),
    ),
  ]);
  const origin = "https://www.savevideos.us";
  function readProduction(path) {
    return new Promise((resolve, reject) => {
      get("http://127.0.0.1:3001" + path, { headers: { Host: new URL(origin).host } }, res => {
        let body = "";
        res.setEncoding("utf8");
        res.on("data", chunk => { body += chunk; });
        res.on("error", reject);
        res.on("end", () => resolve({ body, headers: res.headers, status: res.statusCode }));
      }).on("error", reject);
    });
  }
  const files = ["/sitemap.xml", "/sitemap-1.xml", "/sitemap-2.xml", "/sitemap-3.xml", "/robots.txt"];
  const responses = await Promise.all(files.map(readProduction));
  const locations = text => [...text.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
  const actual = responses.slice(1, 4).flatMap(r => locations(r.body));
  report.production.push({
    name: "static index, robots and eligible canonical URLs",
    passed: responses.every(r => r.status === 200) &&
      responses[4].body.includes("Sitemap: " + origin + files[0]) &&
      locations(responses[0].body).join() === files.slice(1, 4).map(p => origin + p).join() &&
      actual.length === sitemapPaths().length &&
      sitemapPaths().every(p => actual.includes(origin + p)),
  });
  const home = (await readProduction("/")).body,
    unsupported = (await readProduction("/threads-downloader/")).body;
  report.production.push({
    name: "production home indexable",
    passed: home.includes('content="index,follow,max-image-preview:large"'),
  });
  report.production.push({
    name: "unimplemented service noindex",
    passed: unsupported.includes('content="noindex,follow"'),
  });
  const api = await readProduction("/api/health");
  report.production.push({
    name: "API noindex response header",
    passed: api.headers["x-robots-tag"] === "noindex, nofollow",
  });
  const localSitemap = await (await fetch(local + "/sitemap.xml")).text();
  report.production.push({
    name: "local noindex pages absent from sitemap",
    passed: !localSitemap.includes("<url>"),
  });
} finally {
  production?.kill();
  await browser.close();
  await fs.writeFile(
    "audit/seo/verification.json",
    JSON.stringify(report, null, 2),
  );
}
console.log(
  JSON.stringify(
    {
      pages: report.pages.length,
      failed: report.pages.filter((p) => !p.passed),
      production: report.production,
      consoleErrors: report.consoleErrors,
    },
    null,
    2,
  ),
);
if (
  report.pages.length !== 42 ||
  report.pages.some((p) => !p.passed) ||
  report.production.some((t) => !t.passed) ||
  report.consoleErrors.length
)
  process.exitCode = 1;
