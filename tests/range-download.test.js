import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import { createRangeClient } from "../server/range-download.js";
import { MediaError, validateMediaUrl } from "../server/security.js";
const url = "https://a.googlevideo.com/media";
const bytes = Buffer.from(
  "000000186674797069736f6d0000020069736f6d69736f32",
  "hex",
);
async function fixture(
  run,
  { request, body = bytes, size = body.length } = {},
) {
  const folder = await fs.mkdtemp(path.join(os.tmpdir(), "media-range-test-")),
    file = path.join(folder, "video.mp4");
  let fullCalls = 0;
  const client = createRangeClient({
    resolveTarget: async (raw) => ({
      url: validateMediaUrl(raw, [], ["googlevideo.com"]),
    }),
    request:
      request ||
      (async () =>
        Object.assign(Readable.from([]), { statusCode: 200, headers: {} })),
    openFull: async (raw, options) => {
      fullCalls++;
      assert.deepEqual(options.allowedHosts, []);
      assert.deepEqual(options.allowedSuffixes, ["googlevideo.com"]);
      return {
        stream: Readable.from([body]),
        metadata: { url: raw, size, extension: "mp4" },
      };
    },
  });
  try {
    await run({ client, file, fullCalls: () => fullCalls });
  } finally {
    await fs.unlink(file).catch(() => {});
    await fs.rmdir(folder);
  }
}
test("a server ignoring Range falls back to a complete bounded download", async () =>
  fixture(async ({ client, file, fullCalls }) => {
    assert.equal(
      await client.downloadRanges(url, file, {
        maxBytes: 100,
        expectedBytes: bytes.length,
      }),
      bytes.length,
    );
    assert.deepEqual(await fs.readFile(file), bytes);
    assert.equal(fullCalls(), 1);
  }));
test("a source with HLS can delegate Range rejection without waiting for a slow complete transfer", async () =>
  fixture(async ({ client, file, fullCalls }) => {
    await assert.rejects(
      client.downloadRanges(url, file, {
        maxBytes: 100,
        allowFullFallback: false,
      }),
      (e) => e.code === "RANGE_UNAVAILABLE",
    );
    assert.equal(fullCalls(), 0);
  }));
test("a Range rejection after a partial write restarts cleanly without appending", async () => {
  const body = Buffer.concat([bytes, Buffer.alloc(1024 * 1024, 7)]);
  await fixture(
    async ({ client, file, fullCalls }) => {
      await client.downloadRanges(url, file, {
        maxBytes: body.length + 1,
        expectedBytes: body.length,
      });
      assert.deepEqual(await fs.readFile(file), body);
      assert.equal(fullCalls(), 1);
    },
    {
      body,
      request: async (_target, _signal, start, end) =>
        start === 0
          ? Object.assign(Readable.from([body.subarray(0, end + 1)]), {
              statusCode: 206,
              headers: { "content-range": `bytes 0-${end}/${body.length}` },
            })
          : Object.assign(Readable.from([]), { statusCode: 416, headers: {} }),
    },
  );
});
test("a truncated full response never becomes a successful file", async () =>
  fixture(
    async ({ client, file }) => {
      await assert.rejects(
        client.downloadRanges(url, file, {
          maxBytes: 100,
          expectedBytes: bytes.length + 5,
        }),
        /incomplete/,
      );
      await assert.rejects(fs.stat(file), { code: "ENOENT" });
    },
    { size: null },
  ));
test("fallback enforces the cap and does not save an oversized full response", async () =>
  fixture(async ({ client, file }) => {
    await assert.rejects(
      client.downloadRanges(url, file, { maxBytes: 20 }),
      (e) => e.status === 413,
    );
    await assert.rejects(fs.stat(file), { code: "ENOENT" });
  }));
test("a changed full file is rejected before it can replace the requested stream", async () =>
  fixture(async ({ client, file }) => {
    await assert.rejects(
      client.downloadRanges(url, file, {
        maxBytes: 100,
        expectedBytes: bytes.length + 1,
      }),
      /source file changed/,
    );
    await assert.rejects(fs.stat(file), { code: "ENOENT" });
  }));
test("malformed ranges and rate limits do not invoke the full-file fallback", async () => {
  for (const status of [206, 429])
    await fixture(
      async ({ client, file, fullCalls }) => {
        await assert.rejects(
          client.downloadRanges(url, file, { maxBytes: 100 }),
          (e) => e.status === (status === 429 ? 429 : 413),
        );
        assert.equal(fullCalls(), 0);
      },
      {
        request: async () =>
          Object.assign(Readable.from([]), {
            statusCode: status,
            headers: { "content-range": "bytes 1-5/20" },
          }),
      },
    );
});
test("range probes accept the validated complete transport when partial requests are unavailable", async () =>
  fixture(async ({ client, fullCalls }) => {
    const result = await client.inspectRangedMedia(url, { maxBytes: 100 });
    assert.equal(result.size, bytes.length);
    assert.equal(fullCalls(), 1);
  }));
test("a redirect outside Googlevideo is rejected before any fallback", async () =>
  fixture(
    async ({ client, file, fullCalls }) => {
      await assert.rejects(
        client.downloadRanges(url, file, { maxBytes: 100 }),
        MediaError,
      );
      assert.equal(fullCalls(), 0);
    },
    {
      request: async () =>
        Object.assign(Readable.from([]), {
          statusCode: 302,
          headers: { location: "https://private.example/secret" },
        }),
    },
  ));
