import { test } from "node:test";
import assert from "node:assert/strict";
import { renderPage, routes } from "../server/views.js";
import { routeAliases } from "../server/route-aliases.js";
import { renderCaptions } from "../server/captions.js";
import { getSeoPage } from "../server/seo-pages.js";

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
  const mp3 = "/27-tiktok-mp3-4sA.html";
  assert.ok(links.includes(mp3));
  for (const path of [
    "/16Em/download-from-tiktok",
    mp3,
    "/28-tiktok-mp4-3Bu.html",
  ]) {
    const html = renderPage(path, flags);
    assert.ok(html.split("</nav>")[0].includes(mp3));
    const tools = html.split('class="format-switch"')[1].split("</nav>")[0];
    assert.equal(tools.match(/<a /g).length, 2);
    assert.ok(
      html.indexOf('class="format-switch"') < html.indexOf('id="video-url"'),
    );
    assert.match(tools, /Video \(MP4\)/);
    assert.match(tools, /Audio \(MP3\)/);
    assert.ok(tools.includes(mp3));
    assert.ok(tools.includes(`href="${path}" aria-current="page"`));
  }
  assert.doesNotMatch(
    renderPage("/108-mp4-to-mp3.html", flags),
    /Not available/,
  );
});
