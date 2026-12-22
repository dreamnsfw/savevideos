import { test } from "node:test";
import assert from "node:assert/strict";
import { canonicalTikTokUrl, parseTikTokState } from "../server/tiktok.js";
test("TikTok accepts only full single-video URLs and removes tracking", () => {
  assert.equal(
    canonicalTikTokUrl(
      "https://www.tiktok.com/@sample_creator/video/1234567890123456789?tracking=discard",
    ),
    "https://www.tiktok.com/@sample_creator/video/1234567890123456789",
  );
  for (const url of [
    "https://tiktok.com/@someone",
    "http://tiktok.com/@a/video/1234567890123456789",
    "https://tiktok.com.evil.example/@a/video/1234567890123456789",
    "https://user:pass@tiktok.com/@a/video/1234567890123456789",
  ])
    assert.throws(() => canonicalTikTokUrl(url));
});
test("TikTok parser binds the exact item and refuses private content or unsafe media hosts", () => {
  const make = () => ({
    __DEFAULT_SCOPE__: {
      "webapp.video-detail": {
        statusCode: 0,
        itemInfo: {
          itemStruct: {
            id: "1234567890123456789",
            author: { uniqueId: "example" },
            video: {
              duration: 22,
              downloadAddr: "https://v16-webapp-prime.tiktok.com/video",
            },
          },
        },
      },
    },
  });
  assert.equal(
    parseTikTokState(make(), "1234567890123456789", 1000).source,
    "TikTok",
  );
  assert.throws(() => parseTikTokState(make(), "7689546577026829588", 1000));
  const privateData = make();
  privateData.__DEFAULT_SCOPE__[
    "webapp.video-detail"
  ].itemInfo.itemStruct.privateItem = true;
  assert.throws(() =>
    parseTikTokState(privateData, "1234567890123456789", 1000),
  );
  const hostile = make();
  hostile.__DEFAULT_SCOPE__[
    "webapp.video-detail"
  ].itemInfo.itemStruct.video.downloadAddr = "https://evil.example/video";
  assert.throws(() => parseTikTokState(hostile, "1234567890123456789", 1000));
});
test("TikTok distinguishes a denied file from temporary transport failure", async () => {
  const { checkTikTokResponse } = await import("../server/tiktok.js");
  assert.doesNotThrow(() => checkTikTokResponse(200));
  assert.throws(() => checkTikTokResponse(403), {
    status: 422,
    code: "SOURCE_UNAVAILABLE",
  });
  assert.throws(() => checkTikTokResponse(429), { status: 429 });
  assert.throws(() => checkTikTokResponse(503), { status: 502 });
});
