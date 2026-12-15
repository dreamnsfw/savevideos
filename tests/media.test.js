import test from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { setTimeout as delay } from "node:timers/promises";
import { createMediaClient } from "../server/media.js";
import { validateMediaUrl } from "../server/security.js";

const media = Buffer.concat([Buffer.from("ID3"), Buffer.alloc(61)]);
function fixture(responses) {
  const resolved = [],
    requested = [];
  const client = createMediaClient({
    resolveTarget: async (url, options) => {
      const target = validateMediaUrl(url, options.allowedHosts);
      resolved.push(target.href);
      return { url: target };
    },
    requestMedia: async (target, signal) => {
      requested.push(target.url.href);
      const data = responses.shift();
      const response = Readable.from(
        (async function* () {
          for (const chunk of data.chunks || []) {
            await delay(1);
            yield chunk;
          }
          if (data.stall) await delay(100, undefined, { signal });
          if (data.abort) response.emit("aborted");
        })(),
      );
      response.statusCode = data.status || 200;
      response.headers = data.headers || {};
      const abort = () =>
        response.destroy(signal.reason || new Error("Aborted"));
      signal.addEventListener("abort", abort, { once: true });
      response.once("close", () => signal.removeEventListener("abort", abort));
      return response;
    },
  });
  return { ...client, resolved, requested };
}
async function collect(stream) {
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  return Buffer.concat(chunks);
}

test("revalidates redirect destination before connecting and rejects an outside host", async () => {
  const client = fixture([
    { status: 302, headers: { location: "https://127.0.0.1/private" } },
  ]);
  await assert.rejects(
    client.openMedia("https://media.w3.org/a"),
    /not enabled/,
  );
  assert.equal(client.requested.length, 1);
});
test("follows permitted relative redirects with fresh validation and caps redirect count", async () => {
  const client = fixture([
    { status: 302, headers: { location: "/b" } },
    { chunks: [media] },
  ]);
  const result = await client.openMedia("https://media.w3.org/a");
  assert.equal(result.metadata.url, "https://media.w3.org/b");
  assert.deepEqual(await collect(result.stream), media);
  assert.equal(client.resolved.length, 2);
  const loop = fixture(
    Array.from({ length: 4 }, () => ({
      status: 302,
      headers: { location: "/loop" },
    })),
  );
  await assert.rejects(
    loop.openMedia("https://media.w3.org/a"),
    /Too many redirects/,
  );
  assert.equal(loop.requested.length, 4);
});
test("preserves a signature split across network chunks", async () => {
  const client = fixture([
    {
      chunks: [
        media.subarray(0, 1),
        media.subarray(1, 7),
        media.subarray(7, 16),
        media.subarray(16),
      ],
    },
  ]);
  const result = await client.openMedia("https://media.w3.org/a");
  assert.equal(result.metadata.format, "mp3");
  assert.deepEqual(await collect(result.stream), media);
});
test("enforces byte limit for chunked responses without Content-Length", async () => {
  const client = fixture([
    { chunks: [media.subarray(0, 16), media.subarray(16)] },
  ]);
  const result = await client.openMedia("https://media.w3.org/a", {
    maxBytes: 32,
  });
  await assert.rejects(collect(result.stream), /size limit/);
});
test("rejects advertised oversized files before reading", async () => {
  const client = fixture([
    { headers: { "content-length": "1000" }, chunks: [] },
  ]);
  await assert.rejects(
    client.openMedia("https://media.w3.org/a", { maxBytes: 32 }),
    /size limit/,
  );
});
test("rejects HTML even when upstream claims video MIME", async () => {
  const client = fixture([
    {
      headers: { "content-type": "video/mp4" },
      chunks: [Buffer.from("<!doctype html><title>error</title>")],
    },
  ]);
  await assert.rejects(client.openMedia("https://media.w3.org/a"), /supported/);
});
test("rejects short content against Content-Length and upstream aborts", async () => {
  for (const data of [
    { headers: { "content-length": "128" } },
    { abort: true },
  ]) {
    const client = fixture([{ ...data, chunks: [media] }]);
    const result = await client.openMedia("https://media.w3.org/a");
    await assert.rejects(collect(result.stream), /incomplete|interrupted/);
  }
});
test("deadline and caller cancellation stop a stalled media body", async () => {
  const timed = fixture([{ chunks: [], stall: true }]);
  await assert.rejects(
    timed.openMedia("https://media.w3.org/a", { timeoutMs: 20 }),
    /timed out|cancelled/,
  );
  const cancelled = fixture([{ chunks: [media], stall: true }]);
  const controller = new AbortController();
  const result = await cancelled.openMedia("https://media.w3.org/a", {
    signal: controller.signal,
  });
  const consumed = collect(result.stream);
  controller.abort(new Error("Caller cancelled"));
  await assert.rejects(consumed, /cancelled/);
});
