import http from "node:http";
import fs from "node:fs/promises";
import { createReadStream } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { randomBytes } from "node:crypto";
import { pipeline } from "node:stream/promises";
import { openMedia, DEFAULT_MAX_BYTES } from "./media.js";
import { resolveSource, sourceKind } from "./source-resolver.js";
import { extractCaptions, downloadCaptions } from "./captions.js";
import { routeAliases } from "./route-aliases.js";
import { mergeEnabled, prepareMerged } from "./merge.js";
import { prepareSegmented } from "./segmented-download.js";
import { audioPage, pageOperation, pageSource } from "./capabilities.js";
import { publicIndexingEnabled, sitemapPaths } from "./seo.js";
import { getSeoPage } from "./seo-pages.js";
import { convertUpload } from "./conversion.js";
import { youtubeEnabled } from "./youtube.js";
import { instagramEnabled } from "./instagram.js";
import { tiktokEnabled } from "./tiktok.js";
import { DEFAULT_ALLOWED_HOSTS, MediaError } from "./security.js";
import { renderPage, renderNotFound, routes, escape } from "./views.js";
import { createDownloadTicket, readDownloadTicket } from "./download-ticket.js";
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const host = process.env.HOST || "127.0.0.1",
  port = Number(process.env.PORT || 3000);
const deploymentOrigin = process.env.VERCEL_URL
  ? `https://${process.env.VERCEL_URL}`
  : `http://127.0.0.1:${port}`;
const publicOrigin = new URL(process.env.PUBLIC_ORIGIN || deploymentOrigin)
  .origin;
const allowedHosts = (
  process.env.MEDIA_ALLOWED_HOSTS || DEFAULT_ALLOWED_HOSTS.join(",")
)
  .split(",")
  .map((x) => x.trim().toLowerCase())
  .filter(Boolean);
const maxBytes = Number(process.env.MAX_DOWNLOAD_BYTES || DEFAULT_MAX_BYTES);
const statelessContainer =
  process.env.VERCEL === "1" && Boolean(process.env.RUNTIME_DIR);
const youtubeMaxBytes = Number(
  process.env.YOUTUBE_MAX_DOWNLOAD_BYTES ||
    process.env.MAX_DOWNLOAD_BYTES ||
    512 * 1024 * 1024,
);
const downloadTimeoutMs = Number(process.env.DOWNLOAD_TIMEOUT_MS || 180000);
const indexingEnabled = publicIndexingEnabled(
  publicOrigin,
  process.env.INDEXABLE === "true",
);
const jobs = new Map(),
  buckets = new Map();
let active = 0;
const ttl = 5 * 60 * 1000;
const prune = setInterval(() => {
  const now = Date.now();
  for (const [k, v] of jobs)
    if (v.expires < now) {
      jobs.delete(k);
      v.media.cleanup?.().catch(() => {});
    }
  for (const [k, v] of buckets) if (v.until < now) buckets.delete(k);
}, 30000);
prune.unref();
const options = { allowedHosts, maxBytes };
function sendJSON(res, status, data) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(JSON.stringify(data));
}
function session(req, res, create = false) {
  const existing = /\bsf_session=([a-f0-9]{64})\b/.exec(
    req.headers.cookie || "",
  )?.[1];
  if (existing) return existing;
  if (!create) return null;
  const id = randomBytes(32).toString("hex");
  res.setHeader(
    "Set-Cookie",
    `sf_session=${id}; HttpOnly; SameSite=Strict; Path=/; Max-Age=3600${publicOrigin.startsWith("https:") ? "; Secure" : ""}`,
  );
  return id;
}
async function body(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 5000) throw new MediaError("Request is too large.", 413);
    chunks.push(chunk);
  }
  try {
    const value = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (!value || typeof value !== "object" || Array.isArray(value))
      throw new Error();
    return value;
  } catch {
    throw new MediaError("Send a JSON object containing a media URL.");
  }
}
async function withSlot(action) {
  if (active >= 4)
    throw new MediaError(
      "The downloader is busy. Please try again shortly.",
      429,
    );
  active++;
  try {
    return await action();
  } finally {
    active--;
  }
}
// Only requests admitted by withSlot can wait here, bounding the queue.
// Hold the slot through cleanup because the temporary file still uses disk.
let preparationTail = Promise.resolve();
async function withMediaProcessor(signal, action) {
  const previous = preparationTail;
  let release;
  preparationTail = new Promise((resolve) => {
    release = resolve;
  });
  await previous;
  try {
    signal.throwIfAborted();
    return await action();
  } finally {
    release();
  }
}
const requestHandler = async (req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: https://i.ytimg.com https://*.dmcdn.net; font-src 'self'; media-src 'self' blob:; connect-src 'self'; frame-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'",
  );
  res.setHeader(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()",
  );
  try {
    const expectedHost = new URL(publicOrigin).host;
    const indexable =
      indexingEnabled &&
      req.headers.host === expectedHost &&
      process.env.VERCEL_ENV !== "preview";
    const deploymentHosts = [
      process.env.VERCEL_URL,
      process.env.VERCEL_BRANCH_URL,
      process.env.VERCEL_PROJECT_PRODUCTION_URL,
    ].filter(Boolean);
    if (
      ![
        expectedHost,
        `127.0.0.1:${port}`,
        `localhost:${port}`,
        ...deploymentHosts,
      ].includes(req.headers.host)
    )
      throw new MediaError("Unrecognized host.", 403);
    const u = new URL(req.url, publicOrigin);
    const rewrittenApiPath = u.searchParams.get("__path");
    if (rewrittenApiPath && /^\/api\/[a-z0-9/_-]+$/i.test(rewrittenApiPath)) {
      u.pathname = rewrittenApiPath;
      u.searchParams.delete("__path");
    }
    if (u.pathname.startsWith("/api/"))
      res.setHeader("X-Robots-Tag", "noindex, nofollow");
    if (
      req.headers.origin &&
      req.headers.origin !== publicOrigin &&
      !(
        deploymentHosts.includes(req.headers.host) &&
        req.headers.origin === `https://${req.headers.host}`
      ) &&
      !(
        [`127.0.0.1:${port}`, `localhost:${port}`].includes(req.headers.host) &&
        req.headers.origin === `http://${req.headers.host}`
      )
    )
      throw new MediaError("Cross-origin requests are not allowed.", 403);
    if (u.pathname === "/api/health" && req.method === "GET")
      return sendJSON(res, 200, {
        status: "ok",
        activeJobs: jobs.size,
        adapters: [
          "direct-media",
          ...(youtubeEnabled ? ["youtube-public-combined-mp4"] : []),
          ...(instagramEnabled ? ["instagram-public-mp4"] : []),
          ...(tiktokEnabled ? ["tiktok-public-browser-mp4"] : []),
        ],
        allowedHosts,
        maxDownloadBytes: maxBytes,
        maxYouTubeDownloadBytes: youtubeMaxBytes,
      });
    if (u.pathname === "/api/resolve" && req.method === "POST") {
      if (
        !String(req.headers["content-type"] || "").startsWith(
          "application/json",
        )
      )
        throw new MediaError("Use application/json.", 415);
      const key = req.socket.remoteAddress,
        now = Date.now();
      let bucket = buckets.get(key);
      if (!bucket || bucket.until < now) {
        bucket = { count: 0, until: now + 60000 };
        buckets.set(key, bucket);
      }
      if (++bucket.count > 30)
        throw new MediaError("Too many requests. Try again in a minute.", 429);
      if (jobs.size >= 250)
        throw new MediaError(
          "The downloader is busy. Please try again shortly.",
          429,
        );
      const owner = session(req, res, true),
        input = await body(req);
      if (
        typeof input.url !== "string" ||
        !input.url.trim() ||
        input.url.length > 4096
      )
        throw new MediaError("Enter a valid HTTPS media URL.");
      if (routeAliases.has(input.page))
        input.page = routeAliases.get(input.page);
      if (
        input.page !== undefined &&
        input.page !== "/" &&
        !routes.has(input.page)
      )
        throw new MediaError("Choose an existing downloader page.", 422);
      const operation = input.operation || "video";
      if (!["video", "subtitles", "transcript"].includes(operation))
        throw new MediaError("This operation is not supported.", 422);
      if (input.page && pageOperation(input.page) !== operation)
        throw new MediaError(
          "This page does not support the requested operation.",
          422,
        );
      const expectedSource = input.page && pageSource(input.page);
      if (
        input.page?.includes("instagram-stories") &&
        !/^https:\/\/(www\.)?instagram\.com\/stories\//i.test(input.url)
      )
        throw new MediaError(
          "Paste a link to one active public Instagram Story video.",
          422,
        );
      if (
        operation === "video" &&
        expectedSource &&
        sourceKind(input.url) !== expectedSource
      )
        throw new MediaError(
          `Use a public ${expectedSource} video URL on this page.`,
          422,
        );
      const controller = new AbortController();
      res.once("close", () => {
        if (!res.writableEnded) controller.abort();
      });
      const resolveMaxBytes =
        sourceKind(input.url) === "youtube" ? youtubeMaxBytes : maxBytes;
      const timeoutError = new MediaError(
        "The source took too long to return video information. Try again later.",
        504,
      );
      const resolveTimeout = Number(process.env.MEDIA_RESOLVE_TIMEOUT_MS);
      const resolveStarted = Date.now();
      const requestId = randomBytes(8).toString("hex");
      res.setHeader("X-Request-Id", requestId);
      let resolveStage = "resolve";
      const deadline =
        Number.isSafeInteger(resolveTimeout) && resolveTimeout > 0
          ? setTimeout(() => controller.abort(timeoutError), resolveTimeout)
          : undefined;
      const media = await withSlot(() =>
        operation === "video"
          ? resolveSource(input.url, {
              ...options,
              maxBytes: resolveMaxBytes,
              signal: controller.signal,
              audioOnly: audioPage(input.page),
              requestId,
              onStage: (stage) => {
                resolveStage = stage;
              },
            })
          : extractCaptions(input.url, {
              signal: controller.signal,
              transcript: operation === "transcript",
            }),
      )
        .catch((error) => {
          const failure =
            controller.signal.reason === timeoutError ? timeoutError : error;
          if (deadline && failure.status >= 500) {
            console.warn("Media resolution failed", {
              requestId,
              source: sourceKind(input.url) || "direct-media",
              operation,
              stage: resolveStage,
              elapsedMs: Date.now() - resolveStarted,
              status: failure.status,
              code:
                failure.status === 504
                  ? "TIMEOUT"
                  : failure.code || "SOURCE_ERROR",
            });
          }
          throw failure;
        })
        .finally(() => clearTimeout(deadline));
      if (controller.signal.reason === timeoutError) {
        await media.cleanup?.();
        throw timeoutError;
      }
      if (controller.signal.aborted || jobs.size >= 250) {
        await media.cleanup?.();
        throw new MediaError(
          "The request was cancelled or the downloader is busy.",
          429,
        );
      }
      const id = randomBytes(32).toString("hex"),
        expires = Date.now() + ttl;
      if (!statelessContainer)
        jobs.set(id, { owner, media, expires, maxBytes: resolveMaxBytes });
      const responseData = {
        id,
        title: media.title,
        source: media.source,
        ...(media.thumbnail ? { thumbnail: media.thumbnail } : {}),
        ...(media.duration !== undefined ? { duration: media.duration } : {}),
        expiresAt: new Date(expires).toISOString(),
        formats: media.formats.map((format) => {
          const {
            id,
            label,
            extension,
            mime,
            size,
            height,
            language,
            merge,
            segmented,
          } = format;
          return {
            id,
            label,
            extension,
            mime,
            size,
            ...(statelessContainer
              ? {
                  downloadId: createDownloadTicket({
                    owner,
                    expires,
                    maxBytes: resolveMaxBytes,
                    // Resolve temporary YouTube URLs on the worker serving the file.
                    format:
                      operation === "video" && media.source === "YouTube"
                        ? {
                            id: format.id,
                            height: format.height,
                            extension: format.extension,
                            label: format.label,
                          }
                        : format,
                    ...(format.localFile ||
                    (operation === "video" && media.source === "YouTube")
                      ? { inputUrl: input.url, page: input.page || "" }
                      : {}),
                  }),
                }
              : {}),
            ...(merge || segmented ? { requiresProcessing: true } : {}),
            ...(language ? { language } : {}),
            ...(height !== undefined ? { height } : {}),
          };
        }),
      };
      // Reuse a completed TikTok file on this worker. Other workers can
      // still resolve the signed ticket when the session moves.
      if (statelessContainer) {
        const cached =
          media.source === "TikTok" &&
          media.formats.length === 1 &&
          media.formats[0].localFile &&
          responseData.formats[0].downloadId;
        if (cached)
          jobs.set(cached, {
            owner,
            media,
            expires,
            maxBytes: resolveMaxBytes,
          });
        else await media.cleanup?.();
      }
      return sendJSON(res, 200, responseData);
    }
    if (u.pathname === "/api/convert" && req.method === "POST") {
      if (
        !String(req.headers["content-type"] || "").startsWith(
          "application/octet-stream",
        )
      )
        throw new MediaError(
          "Upload the file as application/octet-stream.",
          415,
        );
      if (jobs.size >= 250)
        throw new MediaError("The service is busy. Retry shortly.", 429);
      const key = "convert:" + req.socket.remoteAddress,
        now = Date.now();
      let bucket = buckets.get(key);
      if (!bucket || bucket.until < now) {
        bucket = { count: 0, until: now + 60000 };
        buckets.set(key, bucket);
      }
      if (++bucket.count > 10)
        throw new MediaError("Too many conversions. Retry in a minute.", 429);
      const owner = session(req, res, true),
        controller = new AbortController();
      res.once("close", () => {
        if (!res.writableEnded) controller.abort();
      });
      const media = await withSlot(() =>
        convertUpload(req, {
          tool: u.searchParams.get("tool"),
          filename: u.searchParams.get("filename"),
          maxBytes,
          signal: controller.signal,
          start: Number(u.searchParams.get("start") || 0),
          duration: Number(u.searchParams.get("duration") || 10),
        }),
      );
      if (controller.signal.aborted) {
        await media.cleanup();
        return;
      }
      if (statelessContainer) {
        const format = media.formats[0];
        try {
          const stat = await fs.stat(format.localFile);
          res.writeHead(200, {
            "Content-Type": format.mime,
            "Content-Length": stat.size,
            "Content-Disposition": `attachment; filename="converted.${format.extension}"`,
            "X-Output-Extension": format.extension,
            "Cache-Control": "no-store",
          });
          await pipeline(createReadStream(format.localFile), res, {
            signal: controller.signal,
          });
        } finally {
          await media.cleanup?.();
        }
        return;
      }
      const id = randomBytes(32).toString("hex"),
        expires = Date.now() + ttl;
      jobs.set(id, { owner, media, expires });
      return sendJSON(res, 200, {
        id,
        title: media.title,
        source: media.source,
        expiresAt: new Date(expires).toISOString(),
        formats: media.formats.map(({ id, label, extension, mime, size }) => ({
          id,
          label,
          extension,
          mime,
          size,
        })),
      });
    }
    if (u.pathname.startsWith("/api/download/") && req.method === "GET") {
      const id = u.pathname.slice("/api/download/".length);
      const owner = session(req, res);
      let job = jobs.get(id);
      let ticket;
      if (!job && statelessContainer) {
        ticket = readDownloadTicket(id, owner);
        if (ticket)
          job = {
            owner: ticket.owner,
            expires: ticket.expires,
            maxBytes: ticket.maxBytes,
            media: { formats: [ticket.format] },
          };
      }
      if (!job || job.owner !== owner || job.expires < Date.now())
        throw new MediaError(
          "This download has expired or is unavailable. Submit the link again.",
          404,
        );
      const controller = new AbortController();
      res.once("close", () => {
        if (!res.writableEnded) controller.abort();
      });
      if (ticket?.inputUrl) {
        job.media = await withSlot(() =>
          resolveSource(ticket.inputUrl, {
            ...options,
            maxBytes: job.maxBytes,
            signal: controller.signal,
            audioOnly: audioPage(routeAliases.get(ticket.page) || ticket.page),
          }),
        );
        job.transientMedia = true;
        if (job.media.source === "YouTube") {
          const selected = ticket.format;
          job.media.formats = job.media.formats
            .filter(
              (f) =>
                f.height === selected.height &&
                f.extension === selected.extension &&
                f.label === selected.label,
            )
            .slice(0, 1)
            .map((f) => ({ ...f, id: selected.id }));
        }
      }
      const format = job.media.formats.find(
        (f) =>
          f.id === (u.searchParams.get("format") || job.media.formats[0].id),
      );
      if (!format) {
        if (job.transientMedia) await job.media.cleanup?.();
        throw new MediaError("This format is not available.");
      }
      const jobMaxBytes = job.maxBytes || maxBytes;
      try {
        await withSlot(async () => {
          if (format.merge || format.segmented) {
            return withMediaProcessor(controller.signal, async () => {
              const merged = await (
                format.segmented ? prepareSegmented : prepareMerged
              )(format, {
                maxBytes: jobMaxBytes,
                signal: controller.signal,
              });
              try {
                res.writeHead(200, {
                  "Content-Type": format.mime,
                  "Content-Length": merged.size,
                  "Content-Disposition": `attachment; filename="media.${format.extension}"`,
                  "Cache-Control": "no-store",
                });
                await pipeline(createReadStream(merged.file), res, {
                  signal: controller.signal,
                });
              } finally {
                await merged.cleanup();
              }
            });
          }
          if (format.caption) {
            const bytes = await downloadCaptions(
              format,
              controller.signal,
              u.searchParams.get("timestamps") === "1",
            );
            res.writeHead(200, {
              "Content-Type": `${format.mime}; charset=utf-8`,
              "Content-Length": bytes.length,
              "Content-Disposition": `attachment; filename="captions.${format.extension}"`,
              "Cache-Control": "no-store",
            });
            res.end(bytes);
            return;
          }
          if (format.localFile) {
            const stat = await fs.stat(format.localFile);
            if (stat.size !== format.size)
              throw new MediaError(
                "This cached download is unavailable. Submit the link again.",
                410,
              );
            res.writeHead(200, {
              "Content-Type": format.mime,
              "Content-Disposition": `attachment; filename="media.${format.extension}"`,
              "Content-Length": stat.size,
              "Cache-Control": "no-store",
            });
            await pipeline(createReadStream(format.localFile), res);
            return;
          }
          const { stream, metadata } = await openMedia(format.url, {
            ...options,
            maxBytes: jobMaxBytes,
            ...format.networkPolicy,
            timeoutMs: downloadTimeoutMs,
            signal: controller.signal,
          });
          res.writeHead(200, {
            "Content-Type": metadata.mime,
            "Content-Disposition": `attachment; filename="${metadata.filename}"`,
            "Cache-Control": "no-store",
            ...(metadata.size !== null
              ? { "Content-Length": metadata.size }
              : {}),
          });
          await pipeline(stream, res);
        });
      } finally {
        if (job.transientMedia) await job.media.cleanup?.();
      }
      return;
    }
    if (u.pathname.startsWith("/api/"))
      throw new MediaError("API route not found.", 404);
    if (!["GET", "HEAD"].includes(req.method))
      throw new MediaError("Method not allowed.", 405);
    if (u.pathname === "/robots.txt") {
      const robots = indexable
        ? `User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ${publicOrigin}/sitemap.xml\n`
        : "User-agent: *\nDisallow: /\n";
      res.writeHead(200, {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public,max-age=300",
      });
      return res.end(robots);
    }
    if (u.pathname === "/sitemap.xml") {
      const availability = {
        youtubeEnabled,
        instagramEnabled,
        tiktokEnabled,
        processingEnabled: mergeEnabled,
      };
      const pages = indexable ? sitemapPaths(availability) : [];
      const xml = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        ...pages.map(
          (page) => `<url><loc>${escape(publicOrigin + page)}</loc></url>`,
        ),
        "</urlset>",
      ].join("");
      res.writeHead(200, {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public,max-age=300",
      });
      return res.end(xml);
    }
    if (
      u.pathname.startsWith("/assets/") ||
      ["/style.css", "/app.js", "/converter.js"].includes(u.pathname)
    ) {
      const filename = path.resolve(
          root,
          "public",
          `.${decodeURIComponent(u.pathname)}`,
        ),
        publicRoot = path.join(root, "public") + path.sep;
      if (!filename.startsWith(publicRoot))
        throw new MediaError("File not found.", 404);
      let bytes;
      try {
        bytes = await fs.readFile(filename);
      } catch {
        throw new MediaError("File not found.", 404);
      }
      const types = {
        ".css": "text/css",
        ".js": "text/javascript",
        ".svg": "image/svg+xml",
        ".png": "image/png",
        ".webp": "image/webp",
        ".woff2": "font/woff2",
      };
      res.writeHead(200, {
        "Content-Type":
          types[path.extname(filename)] || "application/octet-stream",
        "Content-Length": bytes.length,
        "Cache-Control": "public,max-age=3600",
      });
      return res.end(req.method === "HEAD" ? undefined : bytes);
    }
    const canonicalPath =
      routeAliases.get(u.pathname) ||
      (routes.has(u.pathname + "/")
        ? u.pathname + "/"
        : getSeoPage(u.pathname)?.canonical);
    if (canonicalPath && canonicalPath !== u.pathname) {
      res.writeHead(301, {
        Location: new URL(canonicalPath, publicOrigin).href,
        "Cache-Control": "public,max-age=3600",
      });
      return res.end();
    }
    const found = u.pathname === "/" || routes.has(u.pathname);
    session(req, res, true);
    res.writeHead(found ? 200 : 404, {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-cache",
    });
    res.end(
      req.method === "HEAD"
        ? undefined
        : found
          ? renderPage(u.pathname, {
              publicOrigin,
              indexable,
              allowedHosts,
              youtubeEnabled,
              instagramEnabled,
              tiktokEnabled,
            })
          : renderNotFound(),
    );
  } catch (e) {
    if (res.headersSent) {
      res.destroy();
      return;
    }
    const status = e instanceof MediaError ? e.status : 500;
    sendJSON(res, status, {
      error: {
        code:
          e instanceof MediaError &&
          ["SOURCE_VERIFICATION", "SOURCE_UNAVAILABLE"].includes(e.code)
            ? e.code
            : status === 500
              ? "INTERNAL_ERROR"
              : status === 504
                ? "TIMEOUT"
                : status === 429
                  ? "RATE_LIMITED"
                  : "DOWNLOAD_ERROR",
        message:
          status === 500
            ? "An unexpected error occurred. Please try again."
            : e.message,
      },
    });
  }
};
export default requestHandler;
const server = http.createServer(requestHandler);
server.requestTimeout = 240000;
server.headersTimeout = 10000;
server.keepAliveTimeout = 5000;
// Vercel's OCI container functions need an HTTP listener. The regular Vercel
// Node function imports this handler directly and must not open a port.
if (!process.env.VERCEL || process.env.RUNTIME_DIR)
  server.listen(port, host, () =>
    console.log(
      `SaveVideos.us running at ${publicOrigin} (bind ${host}:${port})`,
    ),
  );
