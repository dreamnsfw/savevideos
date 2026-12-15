import https from "node:https";
import { Transform } from "node:stream";
import { MediaError, resolveMediaTarget } from "./security.js";

export const DEFAULT_MAX_BYTES = 100 * 1024 * 1024;
const MIME = {
  mp4: "video/mp4",
  webm: "video/webm",
  mp3: "audio/mpeg",
  ogg: "audio/ogg",
};
export function detectMediaType(bytes) {
  if (
    bytes.length >= 12 &&
    bytes.readUInt32BE(0) >= 12 &&
    bytes.readUInt32BE(0) <= 1024 * 1024 &&
    bytes.toString("ascii", 4, 8) === "ftyp"
  )
    return "mp4";
  if (
    bytes.length >= 4 &&
    bytes.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]))
  )
    return "webm";
  if (bytes.length >= 4 && bytes.toString("ascii", 0, 4) === "OggS")
    return "ogg";
  if (bytes.length >= 3 && bytes.toString("ascii", 0, 3) === "ID3")
    return "mp3";
  if (
    bytes.length >= 4 &&
    bytes[0] === 0xff &&
    (bytes[1] & 0xe0) === 0xe0 &&
    (bytes[1] & 0x06) !== 0 &&
    (bytes[2] & 0xf0) !== 0xf0 &&
    (bytes[2] & 0x0c) !== 0x0c
  )
    return "mp3";
  return null;
}
function requestResponse(target, signal, mediaProfile) {
  return new Promise((resolve, reject) => {
    const request = https.get(
      target.url,
      {
        lookup: target.lookup,
        agent: false,
        signal,
        headers: {
          "User-Agent":
            mediaProfile === "vk" || mediaProfile === "youtube"
              ? "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36"
              : "MediaLink/1.0",
          ...(mediaProfile === "vk" ? { Referer: "https://vk.com/" } : {}),
          Accept: "video/*, audio/*",
          "Accept-Encoding": "identity",
        },
      },
      resolve,
    );
    request.on("error", reject);
  });
}
async function openWithDependencies(
  resolveTarget,
  requestMedia,
  rawUrl,
  {
    allowedHosts,
    allowedSuffixes = [],
    maxBytes = DEFAULT_MAX_BYTES,
    signal,
    timeoutMs = 30_000,
    mediaProfile,
  } = {},
) {
  if (
    !Number.isSafeInteger(maxBytes) ||
    maxBytes < 16 ||
    maxBytes > 1024 * 1024 * 1024
  )
    throw new MediaError("Invalid media size limit.");
  const controller = new AbortController();
  const abort = () => controller.abort(signal?.reason);
  if (signal?.aborted) abort();
  else signal?.addEventListener("abort", abort, { once: true });
  const timer = setTimeout(
    () => controller.abort(new MediaError("Media request timed out.", 504)),
    timeoutMs,
  );
  timer.unref();
  const cleanup = () => {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  };
  let response;
  try {
    let nextUrl = rawUrl;
    for (let redirects = 0; ; redirects++) {
      const target = await Promise.race([
        resolveTarget(nextUrl, { allowedHosts, allowedSuffixes }),
        new Promise((_, reject) => {
          if (controller.signal.aborted) reject(controller.signal.reason);
          else
            controller.signal.addEventListener(
              "abort",
              () => reject(controller.signal.reason),
              { once: true },
            );
        }),
      ]);
      response = await requestMedia(target, controller.signal, mediaProfile);
      if ([301, 302, 303, 307, 308].includes(response.statusCode)) {
        response.destroy();
        if (redirects >= 3 || !response.headers.location)
          throw new MediaError("Too many redirects or invalid redirect.");
        nextUrl = new URL(response.headers.location, target.url).href;
        continue;
      }
      if (response.statusCode !== 200)
        throw new MediaError(
          "The media server did not return a downloadable file.",
          502,
        );
      if (
        response.headers["content-encoding"] &&
        response.headers["content-encoding"] !== "identity"
      )
        throw new MediaError("Compressed media responses are not supported.");
      const contentType = String(response.headers["content-type"] || "")
        .split(";")[0]
        .trim()
        .toLowerCase();
      if (
        contentType.startsWith("text/") ||
        contentType.includes("html") ||
        contentType.includes("json") ||
        contentType.includes("xml")
      )
        throw new MediaError(
          "The URL returned a page instead of a media file.",
        );
      const sizeHeader = response.headers["content-length"];
      const size =
        sizeHeader && /^\d+$/.test(sizeHeader) ? Number(sizeHeader) : null;
      if (size !== null && (!Number.isSafeInteger(size) || size > maxBytes))
        throw new MediaError("This file exceeds the download size limit.", 413);
      let count = 0,
        prefix = Buffer.alloc(0),
        accepted = false;
      let accept, fail;
      const ready = new Promise((resolve, reject) => {
        accept = resolve;
        fail = reject;
      });
      const stream = new Transform({
        transform(chunk, _encoding, callback) {
          count += chunk.length;
          if (count > maxBytes)
            return callback(
              new MediaError("This file exceeds the download size limit.", 413),
            );
          if (accepted) return callback(null, chunk);
          prefix = Buffer.concat([prefix, chunk]);
          if (prefix.length < 16) return callback();
          const format = detectMediaType(prefix);
          if (!format)
            return callback(
              new MediaError(
                "The URL did not return a supported MP4, WebM, MP3 or Ogg file.",
              ),
            );
          accepted = true;
          accept({
            format,
            mime: MIME[format],
            extension: format,
            size,
            hostname: target.url.hostname,
            filename: `media.${format}`,
            url: target.url.href,
          });
          callback(null, prefix);
          prefix = null;
        },
        flush(callback) {
          if (size !== null && count !== size)
            return callback(
              new MediaError(
                "The media server returned an incomplete file.",
                502,
              ),
            );
          callback(
            accepted
              ? null
              : new MediaError("The media file is empty or too short."),
          );
        },
      });
      stream.on("error", fail);
      response.on("error", (error) => stream.destroy(error));
      response.on("aborted", () =>
        stream.destroy(
          new MediaError("The media server interrupted the download.", 502),
        ),
      );
      stream.once("close", () => {
        response.destroy();
        cleanup();
      });
      stream.once("end", cleanup);
      response.pipe(stream);
      const metadata = await ready;
      return { stream, metadata };
    }
  } catch (error) {
    response?.destroy();
    cleanup();
    if (error instanceof MediaError) throw error;
    if (controller.signal.aborted)
      throw new MediaError("Media request cancelled or timed out.", 504);
    throw new MediaError("Unable to retrieve media from this host.", 502);
  }
}
// Dependency injection is only for deterministic transport tests; application routes use
// the default client below, whose DNS validation and pinned HTTPS transport are fixed.
export function createMediaClient({
  resolveTarget = resolveMediaTarget,
  requestMedia = requestResponse,
} = {}) {
  const openMedia = (rawUrl, options = {}) =>
    openWithDependencies(resolveTarget, requestMedia, rawUrl, options);
  const inspectMedia = async (rawUrl, options = {}) => {
    const { stream, metadata } = await openMedia(rawUrl, options);
    stream.destroy();
    return metadata;
  };
  return { openMedia, inspectMedia };
}
export const { openMedia, inspectMedia } = createMediaClient();
