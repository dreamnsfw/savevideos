import { test } from "node:test";
import assert from "node:assert/strict";
import { checkExtractedMedia } from "../server/source-resolver.js";
import { MediaError } from "../server/security.js";
const result = () => ({
  formats: [
    { id: "hd", url: "hd", merge: true, size: null },
    { id: "720", url: "720", merge: true, size: null },
    { id: "360", url: "360", size: null },
    { id: "mp3", url: "audio", merge: true, audioOnly: true, size: null },
  ],
});
test("adaptive availability uses the Range transport and never exposes video-only size as merged size", async () => {
  const data = result();
  let calls = 0;
  await checkExtractedMedia(
    data,
    {},
    {
      inspect: () => assert.fail("wrong full-file probe"),
      inspectRange: async () => {
        calls++;
        return { url: "approved-hd", size: 1000 };
      },
    },
  );
  assert.equal(calls, 1);
  assert.equal(data.formats[0].url, "approved-hd");
  assert.equal(data.formats[0].size, null);
});
test("a transient HD rejection falls back to the combined stream without losing MP3 or qualities", async () => {
  const data = result(),
    calls = [];
  const returned = await checkExtractedMedia(
    data,
    {},
    {
      inspectRange: async (url) => {
        calls.push(url);
        throw new MediaError("temporary source rejection", 502);
      },
      inspect: async (url) => {
        calls.push(url);
        return { url: "approved-360", size: 100 };
      },
    },
  );
  assert.deepEqual(calls, ["hd", "360"]);
  assert.equal(returned.formats.length, 4);
  assert.equal(data.formats[2].size, 100);
});
test("all source failures remain an error and cancellation is respected", async () => {
  let calls = 0;
  const fail = async () => {
    calls++;
    throw new MediaError("unavailable", 502);
  };
  await assert.rejects(
    checkExtractedMedia(result(), {}, { inspect: fail, inspectRange: fail }),
    /unavailable/,
  );
  assert.equal(calls, 3);
  await assert.rejects(
    checkExtractedMedia(
      result(),
      { signal: AbortSignal.abort() },
      { inspect: fail, inspectRange: fail },
    ),
    /cancelled/,
  );
});
