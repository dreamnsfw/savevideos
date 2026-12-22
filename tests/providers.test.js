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
import { transientExtraction } from "../server/extractor.js";
test("retry transient failures only, never verification or explicit access limits", () => {
  assert.ok(
    transientExtraction("Dailymotion", "Requested format is not available"),
  );
  assert.ok(transientExtraction("Vimeo", "HTTP Error 503"));
  for (const error of [
    "HTTP Error 403",
    "HTTP Error 429",
    "confirm you're not a bot",
    "sign in",
    "DRM protected",
  ])
    assert.equal(
      transientExtraction(
        "Dailymotion",
        error + " Requested format is not available",
      ),
      false,
    );
});
test("source-specific tools cannot silently perform another platform operation", () => {
  assert.equal(pageSource("/tiktok-to-mp3/"), "tiktok");
  assert.equal(
    sourceKind("https://www.youtube.com/watch?v=BaW_jenozKc"),
    "youtube",
  );
  assert.notEqual(
    pageSource("/tiktok-to-mp3/"),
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
  for (const path of ["/pinterest-video-downloader/", "/tiktok-to-mp3/"]) {
    const html = renderPage(path);
    assert.match(html, /id="download-form"/);
    assert.doesNotMatch(html, /This service is not available in this build/);
    assert.doesNotMatch(
      html,
      /conversion is not implemented here|Pin extraction.*not connected/,
    );
  }
  const html = renderPage("/mp4-to-mp3/");
  assert.match(html, /id="conversion-form"/);
  assert.doesNotMatch(
    html,
    /File conversion unavailable|Conversion is not implemented/,
  );
});
import { facebookTracks } from "../server/providers.js";
test("Facebook keeps both unnamed heights and pairs vertical tracks with audio", () => {
  const base = {
    protocol: "https",
    ext: "mp4",
    url: "https://cdn.fbcdn.net/media.mp4",
  };
  const formats = ["sd", "hd"].map((format_id) => ({ ...base, format_id }));
  assert.deepEqual(
    selectProviderFormats({ formats }, providers.facebook, 1000).map(
      (f) => f.label,
    ),
    ["MP4 · SD", "MP4 · HD"],
  );
  const video = {
    ...base,
    width: 720,
    height: 1280,
    format_id: "video1",
    acodec: "none",
    vcodec: "av01",
  };
  formats.push(video);
  assert.equal(facebookTracks({ formats }, "", 1000).length, 0);
  formats.push(
    { ...base, ext: "m4a", vcodec: "none", acodec: "aac", format_id: "sound" },
    { ...video, format_id: "video2", tbr: 1500 },
    { ...video, has_drm: true, height: 1920 },
  );
  const tracks = facebookTracks({ formats }, "", 1000);
  assert.equal(tracks.length, 1);
  assert.match(tracks[0].label, /720p/);
  assert.deepEqual(tracks[0].segmented.ids, ["video2", "sound"]);
});

test("portrait MP4 labels display the short edge and both dimensions", () => {
  const formats = [
    {
      protocol: "https",
      ext: "mp4",
      width: 480,
      height: 848,
      url: "https://video.dmcdn.net/a.mp4",
    },
  ];
  const [video] = selectProviderFormats(
    { formats },
    providers.dailymotion,
    10000000,
  );
  assert.equal(video.label, "MP4 · 480p · 480×848");
  assert.equal(video.height, 848);
});
