import { test } from "node:test";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { renderPage, routes } from "../server/views.js";
import { routeAliases } from "../server/route-aliases.js";
import { renderCaptions } from "../server/captions.js";
import { getSeoPage } from "../server/seo-pages.js";
import { sitemapPaths } from "../server/seo.js";
import { audioPage, pageOperation } from "../server/capabilities.js";

test("all page links point to clean canonical routes", () => {
  const origin = "https://www.savevideos.us";
  const paths = new Set(["/", ...routes.keys()]);
  for (const path of paths) {
    assert.match(path, /^\/(?:[a-z0-9]+(?:-[a-z0-9]+)*\/)?$/);
    const html = renderPage(path, { ...flags, publicOrigin: origin, indexable: true });
    assert.ok(html.includes(`rel="canonical" href="${origin}${path}"`), path);
    for (const [, href] of html.matchAll(/<a\b[^>]* href="([^"]+)"/g)) {
      const url = new URL(href, origin + path);
      if (href === "/assets/savevideos-helper-1.0.0.zip") {
        assert.equal(path, "/browser-downloader/");
        assert.equal(readFileSync(new URL("../public" + href, import.meta.url)).readUInt32LE(0), 0x04034b50);
        continue;
      }
      if (url.origin === origin) assert.ok(paths.has(url.pathname), path + " links to " + href);
    }
  }
  assert.equal(pageOperation("/youtube-transcript/"), "transcript");
  assert.equal(pageOperation("/youtube-subtitles/"), "subtitles");
  assert.equal(pageOperation("/mp4-to-mp3/"), "convert");
  assert.ok(audioPage(routeAliases.get("/27-tiktok-mp3-4sA.html")));
  assert.ok(!audioPage("/tiktok-to-mp4/"));
});

test("TikTok MP4 is an independent indexable video tool", () => {
  const path = "/tiktok-to-mp4/";
  const html = renderPage(path, {...flags, indexable:true, publicOrigin:"https://www.savevideos.us"});
  assert.ok(sitemapPaths(flags).includes(path));
  assert.ok(html.includes('rel="canonical" href="https://www.savevideos.us/tiktok-to-mp4/"'));
  assert.match(html, /name="robots" content="index,follow[",]/);
  assert.ok(html.includes('data-media-mode="mp4"'));
  assert.equal(routeAliases.get("/28-tiktok-mp4-3Bu.html"), path);
});

test("reference links lead directly to canonical pages", () => {
  for (const [from, to] of routeAliases) {
    assert.ok(!routes.has(from));
    assert.ok(to === "/" || routes.has(to));
    assert.equal(getSeoPage(to).canonical, to);
  }
});
test("timestamped text is optional and leaves timed captions unchanged", () => {
  const cues = { events: [{ tStartMs: 3661999, segs: [{ utf8: "Hello" }] }] };
  assert.equal(renderCaptions(cues, "txt"), "Hello\n");
  assert.equal(renderCaptions(cues, "txt", true), "[01:01:01] Hello\n");
  for (const ext of ["srt", "vtt"])
    assert.equal(renderCaptions(cues, ext), renderCaptions(cues, ext, true));
});

const flags = {
  youtubeEnabled: true,
  tiktokEnabled: true,
  instagramEnabled: true,
  processingEnabled: true,
};
test("directory groups tools with unique working routes and direct TikTok audio links", () => {
  const home = renderPage("/", flags);
  const directory = home
    .split('class="tool-directory">')[1]
    .split('id="enabled-sources"')[0];
  const links = [...directory.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(links).size, links.length);
  for (const link of links) assert.ok(routes.has(link), link);
  assert.equal(directory.match(/class="tool-group"/g).length, 6);
  const mp3 = "/tiktok-to-mp3/";
  assert.ok(links.includes(mp3));
  for (const path of [
    "/tiktok-video-downloader/",
    mp3,
    "/tiktok-to-mp4/",
  ]) {
    const html = renderPage(path, flags);
    assert.ok(html.split("</nav>")[0].includes(mp3));
    const tools = html.split('class="tool-switch"')[1].split("</nav>")[0];
    assert.equal(tools.match(/<a /g).length, 3);
    assert.equal(tools.match(/tiktok\.svg/g).length, 3);
    assert.ok(
      html.indexOf('class="tool-switch"') > html.indexOf('id="result"'),
    );
    assert.match(tools, /TikTok to MP4/);
    assert.match(tools, /TikTok MP3/);
    assert.ok(tools.includes(mp3));
    assert.ok(tools.includes('href="/tiktok-to-mp4/"'));
    assert.ok(tools.includes(`href="${path}" aria-current="page"`));
  }
  assert.doesNotMatch(
    renderPage("/mp4-to-mp3/", flags),
    /Not available/,
  );
});
