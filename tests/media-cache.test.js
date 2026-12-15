import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { cacheMediaReader } from "../server/media-cache.js";
const mp4 = () => {
  const b = Buffer.alloc(64);
  b.writeUInt32BE(24);
  b.write("ftyp", 4);
  return b;
};
test("cache writes exact MP4 bytes and removes its private file", async () => {
  const bytes = mp4();
  const result = await cacheMediaReader(async () => ({ bytes, eof: true }), {
    maxBytes: 100,
    expectedBytes: 64,
  });
  assert.deepEqual(await fs.readFile(result.file), bytes);
  assert.equal(result.size, 64);
  await result.cleanup();
  await assert.rejects(fs.access(result.file));
});
test("cache rejects HTML and files exceeding the byte bound", async () => {
  await assert.rejects(
    cacheMediaReader(
      async () => ({
        bytes: Buffer.from("<html>not media at all</html>"),
        eof: true,
      }),
      { maxBytes: 100 },
    ),
    /not return an MP4/,
  );
  await assert.rejects(
    cacheMediaReader(async () => ({ bytes: mp4(), eof: true }), {
      maxBytes: 32,
    }),
    /size limit/,
  );
});
test("cache detects truncated files rather than accepting a200 response", async () => {
  await assert.rejects(
    cacheMediaReader(async () => ({ bytes: mp4(), eof: true }), {
      maxBytes: 100,
      expectedBytes: 80,
    }),
    /incomplete/,
  );
});
