import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { createEgressProxy } from "./egress-proxy.js";
import { ffmpegPath, mergeEnabled } from "./merge.js";
import {
  MediaError,
  requiresSourceVerification,
  sourceVerificationError,
} from "./security.js";
import { ensureTemporarySpace } from "./storage.js";
import { runtimeDirectory, runtimePath } from "./runtime-paths.js";
const exec = promisify(execFile);
const root = fileURLToPath(new URL("../", import.meta.url));
let busy = false;
const activeFolders = new Set();
async function pruneSegments() {
  const runtime = runtimeDirectory;
  for (const entry of await fs
    .readdir(runtime, { withFileTypes: true })
    .catch(() => [])) {
    if (!entry.isDirectory() || !/^segments-[A-Za-z0-9]{6}$/.test(entry.name))
      continue;
    const folder = path.join(runtime, entry.name);
    if (
      activeFolders.has(folder) ||
      Date.now() - (await fs.lstat(folder)).mtimeMs < 600000
    )
      continue;
    for (const file of await fs.readdir(folder, { withFileTypes: true })) {
      if (file.isFile())
        await fs.unlink(path.join(folder, file.name)).catch(() => {});
    }
    await fs.rmdir(folder).catch(() => {});
  }
}
const pruning = setInterval(() => pruneSegments().catch(() => {}), 60000);
pruning.unref();
pruneSegments().catch(() => {});
// Only provider-selected HLS formats enter here. Network access stays inside the
// DNS-pinned provider proxy; FFmpeg only reads the downloaded local tracks.
export async function prepareSegmented(
  format,
  { maxBytes, signal, onDiagnostic },
) {
  if (!mergeEnabled)
    throw new MediaError("The media processor is not installed.", 503);
  if (busy)
    throw new MediaError(
      "Another video is being prepared. Please retry shortly.",
      429,
    );
  busy = true;
  let folder, proxy, timer;
  let released = false;
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal?.addEventListener("abort", abort, { once: true });
  if (signal?.aborted) abort();
  const cleanup = async () => {
    if (released) return;
    released = true;
    clearInterval(timer);
    await proxy?.close();
    if (folder) {
      for (const entry of await fs
        .readdir(folder, { withFileTypes: true })
        .catch(() => [])) {
        if (entry.isFile())
          await fs.unlink(path.join(folder, entry.name)).catch(() => {});
      }
      await fs.rmdir(folder).catch(() => {});
      activeFolders.delete(folder);
    }
    busy = false;
    signal?.removeEventListener("abort", abort);
  };
  try {
    await fs.mkdir(runtimeDirectory, { recursive: true });
    folder = await fs.mkdtemp(runtimePath("segments-"));
    activeFolders.add(folder);
    await ensureTemporarySpace(
      folder,
      Number.isSafeInteger(format.storageBudget) && format.storageBudget > 0
        ? Math.min(format.storageBudget, maxBytes)
        : maxBytes,
    );
    proxy = await createEgressProxy({
      ...format.networkPolicy,
      timeoutMs: 300000,
      maxBytes: Math.min(maxBytes * 2, 1024 * 1024 * 1024),
      maxConnections: 8,
    });
    let checking = false,
      exceeded = false;
    timer = setInterval(async () => {
      if (checking) return;
      checking = true;
      try {
        const entries = await fs.readdir(folder);
        let size = 0;
        for (const entry of entries)
          size += (await fs.stat(path.join(folder, entry))).size;
        if (size > maxBytes * 2) {
          exceeded = true;
          abort();
        }
      } catch {
      } finally {
        checking = false;
      }
    }, 200);
    timer.unref();
    const inputs = [];
    for (const [i, id] of format.segmented.ids.entries()) {
      const output = path.join(folder, `track-${i}.mp4`);
      const args = [
        "-I",
        path.join(root, "tools/ytdlp_entry.py"),
        "--ignore-config",
        "--no-plugin-dirs",
        "--no-cache-dir",
        "--no-playlist",
        "--no-js-runtimes",
        "--js-runtimes",
        `node:${process.execPath}`,
        "--concurrent-fragments",
        "3",
        "--use-extractors",
        format.segmented.extractor,
        "--format",
        id,
        "--hls-prefer-native",
        "--downloader",
        "m3u8:native",
        "--fixup",
        "never",
        "--no-part",
        "--no-continue",
        "--max-filesize",
        String(maxBytes),
        "--socket-timeout",
        "15",
        "--retries",
        "0",
        "--fragment-retries",
        "0",
        "--abort-on-unavailable-fragments",
        "--extractor-retries",
        "0",
        "--no-progress",
        "--no-warnings",
        "--xff",
        "never",
        "--proxy",
        proxy.url,
        "--output",
        output,
        "--",
        format.segmented.canonical,
      ];
      await exec(process.env.YTDLP_PYTHON || "python", args, {
        cwd: root,
        windowsHide: true,
        timeout: 240000,
        maxBuffer: 65536,
        signal: controller.signal,
        env: {
          ...process.env,
          NO_PROXY: "",
          no_proxy: "",
          PYTHONIOENCODING: "utf-8",
        },
      });
      inputs.push(output);
      const total = (await Promise.all(inputs.map((x) => fs.stat(x)))).reduce(
        (sum, s) => sum + s.size,
        0,
      );
      if (total > maxBytes || exceeded)
        throw new MediaError("The video exceeds the download size limit.", 413);
    }
    const output = path.join(folder, "output.mp4");
    await exec(
      ffmpegPath,
      [
        "-nostdin",
        "-v",
        "error",
        ...inputs.flatMap((x) => [
          "-protocol_whitelist",
          "file,pipe",
          "-format_whitelist",
          "mov,mpegts,aac",
          "-i",
          x,
        ]),
        "-map",
        "0:v:0",
        ...(inputs.length > 1 ? ["-map", "1:a:0"] : ["-map", "0:a:0?"]),
        "-c",
        "copy",
        "-movflags",
        "+faststart",
        "-fs",
        String(maxBytes),
        output,
      ],
      {
        windowsHide: true,
        timeout: 60000,
        maxBuffer: 65536,
        signal: controller.signal,
      },
    );
    const size = (await fs.stat(output)).size;
    if (size < 16 || size >= maxBytes)
      throw new MediaError("The prepared video exceeds the size limit.", 413);
    clearInterval(timer);
    await proxy.close();
    proxy = null;
    return { file: output, size, cleanup };
  } catch (e) {
    onDiagnostic?.(
      String(e.stderr || e.message)
        .replace(/https?:\/\/\S+/g, "[URL]")
        .slice(-3000),
    );
    await cleanup();
    if (e instanceof MediaError) throw e;
    if (requiresSourceVerification(String(e.stderr || "")))
      throw sourceVerificationError("The video platform");
    if (
      e.code === "ENOSPC" ||
      /No space left on device|not enough space on the disk/i.test(
        String(e.stderr || ""),
      )
    )
      throw new MediaError(
        "The server disk is full. Free disk space and retry the download.",
        507,
      );
    if (/DRM|protected/i.test(String(e.stderr || "")))
      throw new MediaError(
        "This video is protected and cannot be downloaded.",
        422,
      );
    throw new MediaError(
      signal?.aborted
        ? "The request was cancelled."
        : "The source could not deliver a complete video. Submit the link again or choose another quality.",
      signal?.aborted ? 499 : 502,
    );
  }
}
