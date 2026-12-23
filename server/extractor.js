import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { setTimeout as delay } from "node:timers/promises";
import { createEgressProxy } from "./egress-proxy.js";
import {
  MediaError,
  requiresSourceVerification,
  sourceVerificationError,
} from "./security.js";
import { runtimePath } from "./runtime-paths.js";
const exec = promisify(execFile);
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
export const extractorInstalled =
  process.env.YTDLP_ENABLED !== "false" &&
  fs.existsSync(
    process.env.YTDLP_PACKAGE_PATH ||
      runtimePath("yt-dlp", "yt_dlp", "__init__.py"),
  );
export function transientExtraction(source, diagnostic) {
  if (
    requiresSourceVerification(diagnostic) ||
    /403|401|429|private video|sign.?in|log.?in|DRM protected|geo.restrict/i.test(
      diagnostic,
    )
  )
    return false;
  return (
    /timed? out|connection reset|temporary failure|HTTP Error (?:502|503|504)/i.test(
      diagnostic,
    ) ||
    (source === "Dailymotion" &&
      /requested format is not available|no video formats/i.test(diagnostic))
  );
}
export async function runExtractor(
  canonical,
  {
    extractor,
    source,
    allowedHosts,
    allowedSuffixes = [],
    signal,
    onDiagnostic,
    captions = false,
  },
) {
  if (!extractorInstalled)
    throw new MediaError(
      "Video processing is unavailable on this server. Please try again later.",
      503,
    );
  const proxy = await createEgressProxy({
    allowedHosts,
    allowedSuffixes,
    timeoutMs: 45000,
    maxBytes: 16 * 1024 * 1024,
    maxConnections: 8,
  });
  try {
    const projection = captions
      ? '{"metadata":%(.{id,title,duration,is_live,live_status,_type,subtitles,automatic_captions})j}'
      : '{"metadata":%(.{id,title,duration,is_live,live_status,_type,language,thumbnail})j,"formats":%(formats.:.{format_id,url,protocol,ext,vcodec,acodec,width,height,tbr,filesize,has_drm,language,language_preference,format_note,abr})j}';
    const args = [
      "-I",
      path.join(root, "tools/ytdlp_entry.py"),
      "--ignore-config",
      "--no-plugin-dirs",
      "--no-cache-dir",
      "--no-playlist",
      ...(source === "Vimeo" ? ["--check-formats"] : []),
      "--use-extractors",
      extractor,
      "--skip-download",
      ...(captions ? ["--ignore-no-formats-error"] : []),
      ...(source === "Dailymotion" ? ["--format", "best/bestvideo"] : []),
      "--print",
      projection,
      "--socket-timeout",
      "12",
      "--retries",
      "0",
      "--extractor-retries",
      "0",
      "--no-js-runtimes",
      "--js-runtimes",
      `node:${process.execPath}`,
      ...(captions || source === "Dailymotion" ? [] : ["--no-warnings"]),
      "--xff",
      "never",
      "--proxy",
      proxy.url,
      "--",
      canonical,
    ];
    const start = Date.now();
    const run = () =>
      exec(process.env.YTDLP_PYTHON || "python", args, {
        cwd: root,
        windowsHide: true,
        timeout: Math.max(1, 55000 - (Date.now() - start)),
        maxBuffer: 4 * 1024 * 1024,
        signal,
        env: {
          ...process.env,
          NO_PROXY: "",
          no_proxy: "",
          PYTHONIOENCODING: "utf-8",
        },
      });
    const { stdout, stderr } = await run().catch(async (error) => {
      if (
        signal?.aborted ||
        Date.now() - start > 35000 ||
        !transientExtraction(source, String(error.stderr || ""))
      )
        throw error;
      await delay(850, undefined, { signal });
      return run();
    });
    if (captions && requiresSourceVerification(stderr))
      throw sourceVerificationError(source);
    try {
      const result = JSON.parse(stdout);
      return { ...result.metadata, formats: result.formats };
    } catch {
      throw new MediaError("The extractor returned an invalid response.", 502);
    }
  } catch (e) {
    if (e instanceof MediaError) throw e;
    if (signal?.aborted)
      throw new MediaError("The request was cancelled.", 499);
    const rawDiagnostic = String(e.stderr || "");
    onDiagnostic?.({
      source,
      exitCode: e.code,
      signal: e.signal || null,
      stderr: rawDiagnostic.replace(/https?:\/\/\S+/g, "[URL]").slice(0, 3000),
    });
    const diagnostic =
      rawDiagnostic
        .split(/\r?\n/)
        .filter((line) => line.startsWith("ERROR:"))
        .join("\n") || rawDiagnostic;
    if (requiresSourceVerification(diagnostic))
      throw sourceVerificationError(source);
    if (
      /format.*not available|no video formats|DRM protected/i.test(diagnostic)
    )
      throw new MediaError(
        `No accessible download format was found for this ${source} video. Check the owner's download settings.`,
        422,
      );
    if (
      /private video|video unavailable|video is private|not available|has been removed|has been deleted/i.test(
        diagnostic,
      )
    )
      throw new MediaError(
        `This ${source} video is not publicly available.`,
        404,
      );
    if (
      /sign.?in|log.?in|login required|account authentication|age.restricted/i.test(
        diagnostic,
      )
    )
      throw new MediaError(
        `This ${source} video requires sign-in or age verification. Only public content is supported.`,
        422,
      );
    throw new MediaError(
      `Unable to extract this public ${source} video. It may be unavailable, restricted, or the source may have changed. No account cookies are used.`,
      502,
    );
  } finally {
    if (process.env.MEDIA_EXTRACT_DIAGNOSTICS === "true") {
      console.info("Extractor transport", {
        source,
        cancelled: Boolean(signal?.aborted),
        ...proxy.metrics(),
      });
    }
    await proxy.close();
  }
}
