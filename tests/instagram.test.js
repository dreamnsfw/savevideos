import { test } from "node:test";
import assert from "node:assert/strict";
import {
  canonicalInstagramUrl,
  instagramTitle,
  selectInstagramFormats,
} from "../server/instagram.js";
test("Instagram uses the published caption when the extractor title is generic", () => {
  assert.equal(
    instagramTitle({
      title: "Video by creator",
      description: " A published\ncaption ",
    }),
    "A published caption",
  );
  assert.equal(
    instagramTitle({ title: "Original title", description: "Caption" }),
    "Original title",
  );
  assert.equal(
    instagramTitle({ title: "Video by creator" }),
    "Instagram video",
  );
});
test("Instagram input removes tracking and rejects profiles or hostile hosts", () => {
  assert.equal(
    canonicalInstagramUrl(
      "https://www.instagram.com/reel/C0ffee12345/?utm_source=test",
    ),
    "https://www.instagram.com/reel/C0ffee12345/",
  );
  for (const u of [
    "https://instagram.com/profile/",
    "https://instagram.com.evil.example/reel/C0ffee12345/",
    "https://user:pass@instagram.com/reel/C0ffee12345/",
    "http://instagram.com/reel/C0ffee12345/",
  ])
    assert.throws(() => canonicalInstagramUrl(u));
});
test("Instagram exposes only progressive MP4 without inventing codecs or quality", () => {
  const base = {
    protocol: "https",
    ext: "mp4",
    url: "https://instagram.example.fbcdn.net/video",
  };
  const formats = selectInstagramFormats(
    {
      formats: [
        base,
        { ...base, acodec: "none", height: 1920 },
        { ...base, url: "https://evil.example/video", height: 720 },
        { ...base, protocol: "m3u8_native" },
      ],
    },
    1000,
  );
  assert.equal(formats.length, 1);
  assert.equal(formats[0].label, "MP4 · Original");
  assert.equal(formats[0].size, null);
  assert.deepEqual(formats[0].networkPolicy.allowedSuffixes, [
    "fbcdn.net",
    "cdninstagram.com",
  ]);
  assert.throws(() =>
    selectInstagramFormats({ _type: "playlist", formats: [base] }, 1000),
  );
});
