import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { renderPage } from "../server/views.js";
import { seoPages, getSeoPage, links } from "../server/seo-pages.js";
import { sitemapPaths, publicIndexingEnabled } from "../server/seo.js";
const catalog = JSON.parse(
  fs.readFileSync(new URL("../server/catalog.json", import.meta.url), "utf8"),
);
test("every page has explicit original SEO content and all related links exist", () => {
  for (const path of ["/", ...catalog.map((r) => r.path)]) {
    const p = getSeoPage(path);
    assert.ok(p, path);
    assert.ok(p.intro.length > 70, path);
    assert.ok(p.sections.length >= 2, path);
    assert.ok(p.description.length >= 85 && p.description.length < 190, path);
    assert.ok(p.title.length < 70, path);
    for (const related of p.related) assert.ok(seoPages.has(related), related);
  }
  const canonical = [...seoPages.values()].filter(
    (p) => p.path === p.canonical,
  );
  assert.equal(new Set(canonical.map((p) => p.title)).size, canonical.length);
  assert.equal(
    new Set(canonical.map((p) => p.description)).size,
    canonical.length,
  );
});
test("local/private origins cannot become indexable and unsupported resources stay out of sitemap", () => {
  for (const origin of [
    "http://127.0.0.1:3000",
    "http://localhost:3000",
    "https://localhost",
    "https://192.168.1.1",
    "https://internal.local",
  ])
    assert.equal(publicIndexingEnabled(origin, true), false, origin);
  assert.equal(publicIndexingEnabled("https://video.example.com", true), true);
  assert.equal(
    publicIndexingEnabled("https://video.example.com", false),
    false,
  );
  assert.ok(!sitemapPaths().includes("/19wr/"));
  for (const path of sitemapPaths()) {
    assert.equal(getSeoPage(path).eligible, true);
    assert.equal(getSeoPage(path).canonical, path);
  }
});
test("each rendered page has one metadata set, a valid graph and visible truthful content", () => {
  for (const p of seoPages.values()) {
    const html = renderPage(p.path, {
      publicOrigin: "https://video.example.com",
      indexable: true,
      youtubeEnabled: true,
      instagramEnabled: true,
      tiktokEnabled: true,
    });
    assert.equal((html.match(/<h1 /g) || []).length, 1, p.path);
    assert.equal((html.match(/name="description"/g) || []).length, 1, p.path);
    assert.equal((html.match(/rel="canonical"/g) || []).length, 1, p.path);
    assert.equal((html.match(/property="og:title"/g) || []).length, 1, p.path);
    assert.equal(
      (html.match(/application\/ld\+json/g) || []).length,
      1,
      p.path,
    );
    const graph = JSON.parse(
      /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)[1],
    );
    assert.ok(graph["@graph"].some((n) => n["@type"] === "WebPage"));
    if (!p.eligible)
      assert.ok(html.includes('content="noindex,follow"'), p.path);
    assert.ok(!html.includes("aggregateRating"));
    assert.ok(html.includes('class="seo-article"'), p.path);
  }
  const mp3 = renderPage(links.mp3);
  assert.ok(mp3.includes('data-operation="video"'));
  assert.ok(mp3.includes("Convert to MP3"));
});
