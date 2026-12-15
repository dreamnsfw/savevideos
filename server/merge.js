import fs from "node:fs/promises";
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { downloadRanges } from "./range-download.js";
import { MediaError } from "./security.js";
import { ensureTemporarySpace, preparationBudget } from "./storage.js";
const root = fileURLToPath(new URL("../.runtime/", import.meta.url));
const bin = path.join(root, "ffmpeg/imageio_ffmpeg/binaries");
export const ffmpegPath =
  process.env.FFMPEG_PATH ||
  (existsSync(bin)
    ? path.join(
        bin,
        readdirSync(bin).find((n) => /^ffmpeg.*\.exe$/.test(n)) || "missing",
      )
    : "");
export const mergeEnabled = !!ffmpegPath && existsSync(ffmpegPath);
const exec = promisify(execFile);
let busy = false;
async function cleanupAbandonedMerges() {
  if (!existsSync(root)) return;
  for (const entry of await fs.readdir(root, { withFileTypes: true })) {
    if (!entry.isDirectory() || !/^merge-[a-zA-Z0-9]{6}$/.test(entry.name))
      continue;
    const folder = path.join(root, entry.name);
    if (Date.now() - (await fs.lstat(folder)).mtimeMs < 10 * 60 * 1000)
      continue;
    for (const name of ["video.mp4", "audio.m4a", "merged.mp4", "audio.mp3"])
      await fs.unlink(path.join(folder, name)).catch(() => {});
    await fs.rmdir(folder).catch(() => {});
  }
}
const prune = setInterval(
  () => cleanupAbandonedMerges().catch(() => {}),
  60000,
);
prune.unref();
cleanupAbandonedMerges().catch(() => {});
export async function prepareMerged(
  format,
  { maxBytes, signal },
  { download = downloadRanges } = {},
) {
  if (!mergeEnabled)
    throw new MediaError(
      "High-quality merging requires the local FFmpeg setup.",
      503,
    );
  if (busy)
    throw new MediaError(
      "Another media file is being prepared. Please retry shortly.",
      429,
    );
  busy = true;
  let cleanup;
  try {
    await fs.mkdir(root, { recursive: true });
    await ensureTemporarySpace(root, preparationBudget(format, maxBytes));
    const directory = await fs.mkdtemp(path.join(root, "merge-"));
    const video = path.join(directory, "video.mp4"),
      audio = path.join(directory, "audio.m4a"),
      output = path.join(
        directory,
        format.audioOnly ? "audio.mp3" : "merged.mp4",
      );
    cleanup = async () => {
      for (const file of [video, audio, output])
        await fs.unlink(file).catch(() => {});
      await fs.rmdir(directory).catch(() => {});
      busy = false;
    };
    let remaining = maxBytes;
    for (const [url, file, expectedBytes] of format.audioOnly
      ? [[format.url, audio, format.audioBytes]]
      : [
          [format.url, video, format.videoBytes],
          [format.audioUrl, audio, format.audioBytes],
        ]) {
      await download(url, file, {
        maxBytes: remaining,
        signal,
        expectedBytes,
        allowFullFallback: !format.hlsFallback,
      });
      remaining -= (await fs.stat(file)).size;
      if (remaining < 16)
        throw new MediaError(
          "The combined streams exceed the size limit.",
          413,
        );
    }
    await exec(
      ffmpegPath,
      format.audioOnly
        ? [
            "-nostdin",
            "-hide_banner",
            "-loglevel",
            "error",
            "-protocol_whitelist",
            "file,pipe",
            "-f",
            "mov",
            "-i",
            audio,
            "-map",
            "0:a:0",
            "-vn",
            "-c:a",
            "libmp3lame",
            "-q:a",
            "2",
            "-threads",
            "2",
            "-fs",
            String(maxBytes),
            output,
          ]
        : [
            "-nostdin",
            "-hide_banner",
            "-loglevel",
            "error",
            "-protocol_whitelist",
            "file,pipe",
            "-f",
            "mov",
            "-i",
            video,
            "-protocol_whitelist",
            "file,pipe",
            "-f",
            "mov",
            "-i",
            audio,
            "-map",
            "0:v:0",
            "-map",
            "1:a:0",
            "-c",
            "copy",
            "-movflags",
            "+faststart",
            "-fs",
            String(maxBytes),
            output,
          ],
      { windowsHide: true, timeout: 60000, maxBuffer: 65536, signal },
    );
    const stat = await fs.stat(output);
    if (stat.size < 16 || stat.size >= maxBytes)
      throw new MediaError("The prepared file exceeds the size limit.", 413);
    return { file: output, size: stat.size, cleanup };
  } catch (error) {
    if (cleanup) await cleanup();
    else busy = false;
    if (
      error.code === "RANGE_UNAVAILABLE" &&
      format.hlsFallback &&
      !signal?.aborted
    ) {
      const { prepareSegmented } = await import("./segmented-download.js");
      return prepareSegmented(format.hlsFallback, { maxBytes, signal });
    }
    if (error instanceof MediaError) throw error;
    if (
      error.code === "ENOSPC" ||
      /No space left on device|not enough space on the disk/i.test(
        String(error.stderr || ""),
      )
    )
      throw new MediaError(
        "The server disk is full. Free disk space and retry the download.",
        507,
      );
    throw new MediaError(
      signal?.aborted
        ? "The download was cancelled."
        : "Unable to prepare this quality. Try another available format.",
      502,
    );
  }
}
