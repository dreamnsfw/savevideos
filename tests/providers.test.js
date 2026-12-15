import { test } from "node:test";
import assert from "node:assert/strict";
import {
  canonicalProviderUrl,
  identifyProvider,
  selectProviderFormats,
  providers,
} from "../server/providers.js";
import { pageSource } from "../server/capabilities.js";
import { sourceKind } from "../server/source-resolver.js";
test("source-specific tools cannot silently perform another platform operation", () => {
  assert.equal(pageSource("/27-tiktok-mp3-4sA.html"), "tiktok");
  assert.equal(
    sourceKind("https://www.youtube.com/watch?v=BaW_jenozKc"),
    "youtube",
  );
  assert.notEqual(
    pageSource("/27-tiktok-mp3-4sA.html"),
    sourceKind("https://www.youtube.com/watch?v=BaW_jenozKc"),
  );
  assert.equal(pageSource("/"), null);
});
test("public provider URLs reject credentials, collections, suffix spoofing and HTTP", () => {
  assert.equal(
    identifyProvider("https://www.pinterest.com/pin/123/"),
    "pinterest",
  );
  for (const url of [
    "http://www.pinterest.com/pin/123/",
    "https://user@www.pinterest.com/pin/123/",
    "https://www.pinterest.com/board/123/",
    "https://www.pinterest.com.evil.test/pin/123/",
    "https://www.pinterest.com:444/pin/123/",
  ])
    assert.throws(() => canonicalProviderUrl(url));
  assert.equal(
    canonicalProviderUrl("https://www.pinterest.com/pin/123/?tracking=yes"),
    "https://www.pinterest.com/pin/123/",
  );
  assert.throws(() => canonicalProviderUrl("https://www.facebook.com/watch/"));
  assert.equal(
    canonicalProviderUrl(
      "https://www.facebook.com/video.php?v=123&tracking=yes",
    ),
    "https://www.facebook.com/video.php?v=123",
  );
});
test("progressive provider formats exclude DRM, separate audio/video, low quality, unsafe hosts and oversized files", () => {
  const base = {
    protocol: "https",
    ext: "mp4",
    vcodec: "h264",
    acodec: "aac",
    height: 720,
    url: "https://v.pinimg.com/video.mp4",
  };
  const formats = [
    base,
    { ...base, height: 360 },
    { ...base, height: 240 },
    { ...base, has_drm: true },
    { ...base, acodec: "none" },
    { ...base, vcodec: "none" },
    { ...base, url: "https://v.pinimg.com.evil.test/video.mp4" },
    { ...base, filesize: 1000000 },
  ];
  assert.deepEqual(
    selectProviderFormats({ formats }, providers.pinterest, 100000).map(
      (f) => f.height,
    ),
    [720, 360],
  );
  assert.throws(() =>
    selectProviderFormats(
      { formats, is_live: true },
      providers.pinterest,
      100000,
    ),
  );
});
test("new converters and public tools render real controls without stale unavailable messages", async () => {
  const { renderPage } = await import("../server/views.js");
  for (const path of ["/download-from-pinterest", "/27-tiktok-mp3-4sA.html"]) {
    const html = renderPage(path);
    assert.match(html, /id="download-form"/);
    assert.doesNotMatch(html, /This service is not available in this build/);
    assert.doesNotMatch(
      html,
      /conversion is not implemented here|Pin extraction.*not connected/,
    );
  }
  const html = renderPage("/108-mp4-to-mp3.html");
  assert.match(html, /id="conversion-form"/);
  assert.doesNotMatch(
    html,
    /File conversion unavailable|Conversion is not implemented/,
  );
});
