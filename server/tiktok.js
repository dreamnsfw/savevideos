import fs from "node:fs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { ffmpegPath, mergeEnabled } from "./merge.js";
import { chromium } from "playwright";
import { createEgressProxy } from "./egress-proxy.js";
import { MediaError, validateMediaUrl } from "./security.js";
import { cacheMediaReader } from "./media-cache.js";
import { convertUpload } from "./conversion.js";
const executablePath =
  process.env.CHROME_PATH ||
  (process.env.RUNTIME_DIR
    ? chromium.executablePath()
    : "C:/Program Files/Google/Chrome/Application/chrome.exe");
export const tiktokEnabled =
  process.env.TIKTOK_ENABLED !== "false" && fs.existsSync(executablePath);
let active = 0;
const run = promisify(execFile);
export async function videoCover(file, signal) {
  if (!mergeEnabled || signal?.aborted) return;
  try {
    const { stdout } = await run(
      ffmpegPath,
      [
        "-nostdin",
        "-v",
        "error",
        "-protocol_whitelist",
        "file,pipe",
        "-f",
        "mov",
        "-threads",
        "1",
        "-i",
        file,
        "-map",
        "0:v:0",
        "-frames:v",
        "1",
        "-an",
        "-vf",
        "scale=480:480:force_original_aspect_ratio=decrease",
        "-threads",
        "1",
        "-c:v",
        "mjpeg",
        "-q:v",
        "4",
        "-f",
        "image2pipe",
        "pipe:1",
      ],
      {
        encoding: "buffer",
        maxBuffer: 192 * 1024,
        timeout: 5000,
        signal,
        windowsHide: true,
      },
    );
    if (stdout.length > 4 && stdout.readUInt16BE(0) === 0xffd8)
      return "data:image/jpeg;base64," + stdout.toString("base64");
  } catch {
    // A missing cover should not prevent a download.
  }
}
export function checkTikTokResponse(status) {
  if ([401, 403, 404, 410, 451].includes(status))
    throw new MediaError(
      "TikTok did not make this file available to SaveVideos. Open the video in TikTok and check Share → Save video.",
      422,
      "SOURCE_UNAVAILABLE",
    );
  if (status === 429)
    throw new MediaError("TikTok is limiting requests. Try again later.", 429);
  if (status !== 200)
    throw new MediaError(
      "TikTok could not deliver the video. Please try again later.",
      502,
    );
}
export function isTikTokInput(raw) {
  try {
    return ["www.tiktok.com", "tiktok.com"].includes(new URL(raw).hostname);
  } catch {
    return false;
  }
}
export function canonicalTikTokUrl(raw) {
  let u;
  try {
    u = new URL(raw);
  } catch {
    throw new MediaError("Enter a valid TikTok video URL.");
  }
  const match = /^\/@([A-Za-z0-9_.]{1,50})\/video\/(\d{15,22})\/?$/.exec(
    u.pathname,
  );
  if (
    u.protocol !== "https:" ||
    u.username ||
    u.password ||
    u.port ||
    !["www.tiktok.com", "tiktok.com"].includes(u.hostname) ||
    !match
  )
    throw new MediaError(
      "Use a full public HTTPS TikTok video URL. Profiles and short redirects are not supported.",
    );
  return `https://www.tiktok.com/@${match[1]}/video/${match[2]}`;
}
export function parseTikTokState(data, expectedId, maxBytes) {
  const detail = data?.__DEFAULT_SCOPE__?.["webapp.video-detail"];
  const item = detail?.itemInfo?.itemStruct;
  if (
    !item ||
    String(item.id) !== expectedId ||
    detail.statusCode !== 0 ||
    item.privateItem ||
    item.secret ||
    item.forFriend ||
    item.takeDown ||
    item.isProhibited ||
    item.item_control?.can_download === false ||
    item.downloadOff === true ||
    item.video?.downloadOff === true
  )
    throw new MediaError(
      "No public downloadable TikTok video was returned for this link.",
      422,
    );
  const video = item.video;
  if (!video || !Number.isFinite(video.duration) || video.duration <= 0)
    throw new MediaError(
      "This TikTok video is unavailable or is a live stream.",
      422,
    );
  if (Number.isSafeInteger(video.size) && video.size > maxBytes)
    throw new MediaError("This file exceeds the download size limit.", 413);
  // Use the published video stream for webapp links across regional hosts.
  const direct = video.downloadAddr;
  if (direct) validateMediaUrl(direct, [], ["tiktok.com", "tiktokcdn.com"]);
  const url =
    direct && new URL(direct).hostname.endsWith(".tiktokcdn.com")
      ? direct
      : video.playAddr || direct;
  validateMediaUrl(url, [], ["tiktok.com", "tiktokcdn.com"]);
  return {
    title: String(
      item.desc ||
        `TikTok video${item.author?.uniqueId ? " by @" + item.author.uniqueId : ""}`,
    ).slice(0, 180),
    source: "TikTok",
    duration: video.duration,
    formats: [
      {
        id: "tiktok-original",
        url,
        label:
          url === video.downloadAddr ? "MP4 · Original" : "MP4 · Web video",
        extension: "mp4",
        mime: "video/mp4",
        size: null,
        networkPolicy: {
          allowedHosts: [],
          allowedSuffixes: ["tiktok.com", "tiktokcdn.com"],
        },
      },
    ],
  };
}
export async function extractTikTok(
  raw,
  { maxBytes, signal, onDiagnostic, audioOnly = false } = {},
) {
  const canonical = canonicalTikTokUrl(raw),
    expectedId = canonical.split("/").pop();
  if (!tiktokEnabled)
    throw new MediaError(
      "Public TikTok extraction is not installed. See the optional browser setup in README.",
      503,
    );
  if (active >= 2)
    throw new MediaError(
      "TikTok processing is busy. Please try again shortly.",
      429,
    );
  if (signal?.aborted) throw new MediaError("The request was cancelled.", 499);
  active++;
  let browser, proxy, timer;
  const close = () => browser?.close().catch(() => {});
  signal?.addEventListener("abort", close, { once: true });
  try {
    proxy = await createEgressProxy({
      allowedHosts: ["www.tiktok.com", "tiktok.com"],
      allowedSuffixes: ["tiktok.com", "tiktokcdn.com"],
      timeoutMs: 90000,
      maxBytes: 48 * 1024 * 1024,
      maxConnections: 4,
    });
    const p = new URL(proxy.url);
    const inspection = (async () => {
      browser = await chromium.launch({
        executablePath,
        headless: true,
        timeout: 10000,
        args: [
          "--disable-quic",
          "--force-webrtc-ip-handling-policy=disable_non_proxied_udp",
        ],
        proxy: {
          server: `http://${p.hostname}:${p.port}`,
          username: decodeURIComponent(p.username),
          password: decodeURIComponent(p.password),
          bypass: "<-loopback>",
        },
      });
      if (signal?.aborted)
        throw new MediaError("The request was cancelled.", 499);
      const context = await browser.newContext({ javaScriptEnabled: false });
      const page = await context.newPage();
      let mediaNavigation = false;
      await context.route("**/*", (route) => {
        try {
          const r = route.request(),
            u = new URL(r.url());
          if (
            r.isNavigationRequest() &&
            r.frame() === page.mainFrame() &&
            r.resourceType() === "document" &&
            r.method() === "GET" &&
            u.protocol === "https:"
          ) {
            if (
              !mediaNavigation &&
              ["www.tiktok.com", "tiktok.com"].includes(u.hostname)
            )
              return route.continue();
            if (mediaNavigation) {
              validateMediaUrl(r.url(), [], ["tiktok.com", "tiktokcdn.com"]);
              return route.continue();
            }
          }
        } catch {}
        return route.abort();
      });
      const response = await page.goto(canonical, {
        waitUntil: "domcontentloaded",
        timeout: 30000,
      });
      if (response?.status() !== 200)
        console.warn("TikTok metadata response", response?.status());
      checkTikTokResponse(response?.status());
      const json = await page
        .locator("#__UNIVERSAL_DATA_FOR_REHYDRATION__")
        .textContent({ timeout: 5000 });
      if (Buffer.byteLength(json) > 4 * 1024 * 1024)
        throw new MediaError(
          "The source page exceeds the metadata limit.",
          413,
        );
      let data;
      try {
        data = JSON.parse(json);
      } catch {
        throw new MediaError(
          "The TikTok page returned invalid video metadata.",
          502,
        );
      }
      const result = parseTikTokState(data, expectedId, maxBytes);
      const format = result.formats[0];
      const mediaUrl = format.url;
      const cdp = await context.newCDPSession(page);
      await cdp.send("Fetch.enable", {
        patterns: [{ urlPattern: "*", requestStage: "Response" }],
      });
      let redirects = 0;
      const download = new Promise((resolve, reject) =>
        cdp.on("Fetch.requestPaused", async (event) => {
          let stream,
            continued = false;
          try {
            if (!mediaNavigation) {
              continued = true;
              await cdp.send("Fetch.continueRequest", {
                requestId: event.requestId,
              });
              return;
            }
            validateMediaUrl(
              event.request.url,
              [],
              ["tiktok.com", "tiktokcdn.com"],
            );
            if ([301, 302, 303, 307, 308].includes(event.responseStatusCode)) {
              if (++redirects > 3)
                throw new MediaError("Too many media redirects.", 502);
              continued = true;
              await cdp.send("Fetch.continueRequest", {
                requestId: event.requestId,
              });
              return;
            }
            onDiagnostic?.({
              status: event.responseStatusCode,
              host: new URL(event.request.url).hostname,
              error: event.responseErrorReason,
            });
            if (event.responseStatusCode !== 200)
              console.warn(
                "TikTok media response",
                new URL(event.request.url).hostname,
                format.label,
                event.responseStatusCode,
              );
            checkTikTokResponse(event.responseStatusCode);
            const headers = Object.fromEntries(
              (event.responseHeaders || []).map((h) => [
                h.name.toLowerCase(),
                h.value,
              ]),
            );
            if (!String(headers["content-type"] || "").startsWith("video/"))
              throw new MediaError(
                "TikTok returned a page instead of a video.",
                502,
              );
            const expectedBytes = /^\d+$/.test(headers["content-length"] || "")
              ? Number(headers["content-length"])
              : null;
            stream = (
              await cdp.send("Fetch.takeResponseBodyAsStream", {
                requestId: event.requestId,
              })
            ).stream;
            const cached = await cacheMediaReader(
              async () => {
                const part = await cdp.send("IO.read", {
                  handle: stream,
                  size: 65536,
                });
                return {
                  bytes: Buffer.from(
                    part.data,
                    part.base64Encoded ? "base64" : "utf8",
                  ),
                  eof: part.eof,
                };
              },
              { maxBytes, expectedBytes, signal },
            );
            resolve(cached);
          } catch (e) {
            reject(e);
          } finally {
            if (stream)
              await cdp.send("IO.close", { handle: stream }).catch(() => {});
            if (!continued)
              await cdp
                .send("Fetch.failRequest", {
                  requestId: event.requestId,
                  errorReason: "Aborted",
                })
                .catch(() => {});
          }
        }),
      );
      await page.evaluate((url) => {
        const a = document.createElement("a");
        a.id = "media-download";
        a.href = url;
        a.textContent = "Download";
        document.body.append(a);
      }, mediaUrl);
      mediaNavigation = true;
      await page.locator("#media-download").click({ noWaitAfter: true });
      const cached = await download;
      delete format.url;
      delete format.networkPolicy;
      format.localFile = cached.file;
      format.size = cached.size;
      result.cleanup = cached.cleanup;
      result.thumbnail = await videoCover(cached.file, signal);
      if (audioOnly) {
        try {
          const input = fs.createReadStream(cached.file);
          input.headers = { "content-length": String(cached.size) };
          const converted = await convertUpload(input, {
            tool: "mp4-to-mp3",
            filename: "tiktok.mp4",
            maxBytes,
            signal,
          });
          result.formats = converted.formats;
          result.cleanup = converted.cleanup;
        } finally {
          await cached.cleanup();
        }
      }
      return result;
    })();
    return await Promise.race([
      inspection,
      new Promise((_, reject) => {
        timer = setTimeout(
          () => reject(new MediaError("TikTok processing timed out.", 504)),
          90000,
        );
      }),
    ]);
  } catch (e) {
    onDiagnostic?.({
      source: "TikTok",
      message: String(e.message)
        .replace(/https?:\/\/\S+/g, "[URL]")
        .replace(/[a-f0-9]{64}/g, "[token]")
        .slice(0, 2000),
    });
    if (e instanceof MediaError) throw e;
    if (signal?.aborted)
      throw new MediaError("The request was cancelled.", 499);
    throw new MediaError(
      "Unable to read public video data from this TikTok page. It may be unavailable or the page format may have changed.",
      502,
    );
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", close);
    await close();
    await proxy?.close();
    active--;
  }
}
