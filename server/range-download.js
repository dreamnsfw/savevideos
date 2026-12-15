import https from "node:https";
import fs from "node:fs/promises";
import { createWriteStream } from "node:fs";
import { Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { resolveMediaTarget, MediaError } from "./security.js";
import { detectMediaType, openMedia } from "./media.js";
const CHUNK = 1024 * 1024;
function requestRange(target, signal, start, end) {
  return new Promise((resolve, reject) => {
    const request = https.get(
      target.url,
      {
        lookup: target.lookup,
        agent: false,
        signal,
        headers: {
          Range: `bytes=${start}-${end}`,
          "Accept-Encoding": "identity",
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36",
        },
      },
      resolve,
    );
    request.on("error", reject);
  });
}
export function createRangeClient({
  resolveTarget = resolveMediaTarget,
  request = requestRange,
  openFull = openMedia,
} = {}) {
  async function readRange(url, start, end, signal, maxBytes) {
    const deadline = AbortSignal.any([signal, AbortSignal.timeout(15000)]);
    for (let redirect = 0; redirect <= 3; redirect++) {
      const target = await resolveTarget(url, {
        allowedHosts: [],
        allowedSuffixes: ["googlevideo.com"],
      });
      const response = await request(target, deadline, start, end);
      if ([301, 302, 303, 307, 308].includes(response.statusCode)) {
        response.destroy();
        if (!response.headers.location)
          throw new MediaError("Invalid media redirect.", 502);
        url = new URL(response.headers.location, target.url).href;
        continue;
      }
      const range = /^bytes (\d+)-(\d+)\/(\d+)$/.exec(
        response.headers["content-range"] || "",
      );
      if (response.statusCode !== 206 || !range) {
        response.destroy();
        if (response.statusCode === 429)
          throw new MediaError(
            "The media source is busy. Please retry later.",
            429,
          );
        const failure = new MediaError(
          "The source did not accept a partial download.",
          502,
        );
        failure.code = "RANGE_UNAVAILABLE";
        throw failure;
      }
      const [first, last, total] = range.slice(1).map(Number);
      if (
        ![first, last, total].every(Number.isSafeInteger) ||
        first !== start ||
        total > maxBytes ||
        total < 1 ||
        last !== Math.min(end, total - 1)
      ) {
        response.destroy();
        throw new MediaError("Invalid or oversized media range.", 413);
      }
      const expected = last - first + 1,
        chunks = [];
      let count = 0;
      for await (const chunk of response) {
        count += chunk.length;
        if (count > expected) {
          response.destroy();
          throw new MediaError("Media range exceeded its declared size.", 502);
        }
        chunks.push(chunk);
      }
      if (count !== expected)
        throw new MediaError("The source returned an incomplete range.", 502);
      return { bytes: Buffer.concat(chunks), total, url: target.url.href };
    }
    throw new MediaError("Too many media redirects.", 502);
  }
  async function inspectRangedMedia(url, { maxBytes, signal }) {
    try {
      const controller = signal || AbortSignal.timeout(15000);
      const part = await readRange(url, 0, 16383, controller, maxBytes);
      if (detectMediaType(part.bytes) !== "mp4")
        throw new MediaError("The source did not return an MP4 stream.", 502);
      return { url: part.url, size: part.total };
    } catch (error) {
      if (error.code === "RANGE_UNAVAILABLE" && !signal?.aborted) {
        const { stream, metadata } = await openFull(url, {
          allowedHosts: [],
          allowedSuffixes: ["googlevideo.com"],
          mediaProfile: "youtube",
          maxBytes,
          signal,
          timeoutMs: 15000,
        });
        stream.destroy();
        if (metadata.extension !== "mp4")
          throw new MediaError("The source did not return an MP4 stream.", 502);
        return { url: metadata.url, size: metadata.size };
      }
      if (error instanceof MediaError) throw error;
      throw new MediaError("The source media check failed or timed out.", 502);
    }
  }
  async function downloadComplete(
    url,
    file,
    { maxBytes, signal, expectedBytes },
  ) {
    let stream;
    try {
      const opened = await openFull(url, {
        allowedHosts: [],
        allowedSuffixes: ["googlevideo.com"],
        mediaProfile: "youtube",
        maxBytes,
        signal,
        timeoutMs: 180000,
      });
      stream = opened.stream;
      const size = opened.metadata.size;
      if (opened.metadata.extension !== "mp4")
        throw new MediaError("The source did not return an MP4 stream.", 502);
      if (
        Number.isSafeInteger(expectedBytes) &&
        expectedBytes > 0 &&
        size !== null &&
        size !== expectedBytes
      )
        throw new MediaError(
          "The source file changed. Submit the video link again.",
          502,
        );
      if (size !== null && size > maxBytes)
        throw new MediaError("This file exceeds the download size limit.", 413);
      await fs.unlink(file).catch((error) => {
        if (error.code !== "ENOENT") throw error;
      });
      let count = 0;
      const bounded = new Transform({
        transform(chunk, _encoding, done) {
          count += chunk.length;
          done(
            count > maxBytes
              ? new MediaError(
                  "This file exceeds the download size limit.",
                  413,
                )
              : null,
            chunk,
          );
        },
        flush(done) {
          done(
            count < 16 ||
              (size !== null && count !== size) ||
              (Number.isSafeInteger(expectedBytes) &&
                expectedBytes > 0 &&
                count !== expectedBytes)
              ? new MediaError("The source returned an incomplete file.", 502)
              : null,
          );
        },
      });
      await pipeline(
        stream,
        bounded,
        createWriteStream(file, { flags: "wx", mode: 0o600 }),
        { signal },
      );
      return count;
    } catch (error) {
      stream?.destroy();
      await fs.unlink(file).catch(() => {});
      if (error.code === "ENOSPC")
        throw new MediaError(
          "The server disk is full. Free disk space and retry the download.",
          507,
        );
      if (error instanceof MediaError) throw error;
      throw new MediaError(
        signal?.aborted
          ? "The download was cancelled or timed out."
          : "The source interrupted the complete download. Please retry.",
        502,
      );
    }
  }
  async function downloadRanges(
    url,
    file,
    { maxBytes, signal, expectedBytes, allowFullFallback = true },
  ) {
    const controller = new AbortController();
    const deadline = AbortSignal.any([
      AbortSignal.timeout(180000),
      ...(signal ? [signal] : []),
    ]);
    const combined = AbortSignal.any([controller.signal, deadline]);
    let handle;
    try {
      const get = async (start, end) => {
        let failure;
        for (let attempt = 0; attempt < 3; attempt++) {
          try {
            return await readRange(url, start, end, combined, maxBytes);
          } catch (error) {
            failure = error;
            if (
              combined.aborted ||
              error.status === 413 ||
              error.status === 429 ||
              error.code === "RANGE_UNAVAILABLE"
            )
              break;
          }
        }
        throw failure;
      };
      const first = await get(0, CHUNK - 1);
      if (
        Number.isSafeInteger(expectedBytes) &&
        expectedBytes > 0 &&
        first.total !== expectedBytes
      )
        throw new MediaError(
          "The source file changed. Submit the video link again.",
          502,
        );
      if (detectMediaType(first.bytes) !== "mp4")
        throw new MediaError("The source did not return an MP4 stream.", 502);
      url = first.url;
      handle = await fs.open(file, "wx", 0o600);
      const write = async (bytes, position) => {
        let offset = 0;
        while (offset < bytes.length) {
          const { bytesWritten } = await handle.write(
            bytes,
            offset,
            bytes.length - offset,
            position + offset,
          );
          if (!bytesWritten) throw new Error("Unable to write media");
          offset += bytesWritten;
        }
      };
      await write(first.bytes, 0);
      let position = first.bytes.length;
      const worker = async () => {
        while (position < first.total) {
          const start = position;
          position += CHUNK;
          const part = await get(
            start,
            Math.min(start + CHUNK - 1, first.total - 1),
          );
          if (part.total !== first.total)
            throw new MediaError("The media changed during transfer.", 502);
          await write(part.bytes, start);
        }
      };
      const workers = await Promise.allSettled(
        [worker(), worker(), worker()].map((p) =>
          p.catch((error) => {
            controller.abort();
            throw error;
          }),
        ),
      );
      const rejected = workers.filter((r) => r.status === "rejected");
      const failed =
        rejected.find((r) => [413, 507].includes(r.reason.status)) ||
        rejected.find((r) => r.reason.code === "RANGE_UNAVAILABLE") ||
        rejected[0];
      if (failed) throw failed.reason;
      return first.total;
    } catch (error) {
      controller.abort();
      await handle?.close();
      handle = null;
      if (
        allowFullFallback &&
        error.code === "RANGE_UNAVAILABLE" &&
        !deadline.aborted
      )
        return downloadComplete(url, file, {
          maxBytes,
          signal: deadline,
          expectedBytes,
        });
      if (error instanceof MediaError) throw error;
      if (error.code === "ENOSPC")
        throw new MediaError(
          "The server disk is full. Free disk space and retry the download.",
          507,
        );
      throw new MediaError(
        "The quality transfer failed or timed out. Please retry.",
        502,
      );
    } finally {
      await handle?.close();
    }
  }
  return { inspectRangedMedia, downloadRanges };
}
export const { inspectRangedMedia, downloadRanges } = createRangeClient();
