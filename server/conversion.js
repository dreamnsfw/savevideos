import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { ffmpegPath, mergeEnabled } from "./merge.js";
import { MediaError } from "./security.js";
const exec = promisify(execFile);
const directory = fileURLToPath(
  new URL("../.runtime/conversions/", import.meta.url),
);
const MAX = 100 * 1024 * 1024;
const profiles = {
  mp4: {
    name: "MP4 Converter",
    extension: "mp4",
    mime: "video/mp4",
    accept: ["mp4", "mov", "mkv", "webm"],
    path: "/107-convert-to-mp4.html",
  },
  "mp4-to-mp3": {
    name: "MP4 to MP3",
    extension: "mp3",
    mime: "audio/mpeg",
    accept: ["mp4"],
    path: "/108-mp4-to-mp3.html",
  },
  "mov-to-mp4": {
    name: "MOV to MP4",
    extension: "mp4",
    mime: "video/mp4",
    accept: ["mov"],
    path: "/109-mov-to-mp4.html",
  },
  "mp4-to-gif": {
    name: "MP4 to GIF",
    extension: "gif",
    mime: "image/gif",
    accept: ["mp4"],
    path: "/110-mp4-to-gif.html",
  },
  "mkv-to-mp4": {
    name: "MKV to MP4",
    extension: "mp4",
    mime: "video/mp4",
    accept: ["mkv"],
    path: "/111-mkv-to-mp4.html",
  },
  "webm-to-mp4": {
    name: "WEBM to MP4",
    extension: "mp4",
    mime: "video/mp4",
    accept: ["webm"],
    path: "/112-webm-to-mp4.html",
  },
};
export const conversionProfiles = profiles;
export function conversionForPage(page) {
  return Object.entries(profiles).find(([, p]) => p.path === page)?.[0];
}
let running = 0,
  reserved = 0;
async function cleanupOld() {
  await fs.mkdir(directory, { recursive: true });
  for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
    if (!entry.isDirectory() || !/^job-[A-Za-z0-9]{6}$/.test(entry.name))
      continue;
    const folder = path.join(directory, entry.name),
      stat = await fs.lstat(folder);
    if (Date.now() - stat.mtimeMs < 10 * 60 * 1000) continue;
    for (const name of [
      "input.mp4",
      "input.mov",
      "input.mkv",
      "input.webm",
      "output.mp4",
      "output.mp3",
      "output.gif",
    ])
      await fs.unlink(path.join(folder, name)).catch(() => {});
    await fs.rmdir(folder).catch(() => {});
  }
}
const cleanupTimer = setInterval(() => cleanupOld().catch(() => {}), 60000);
cleanupTimer.unref();
export async function convertUpload(
  request,
  { tool, filename, maxBytes = MAX, signal, start = 0, duration = 10 },
) {
  const profile = profiles[tool];
  if (!profile) throw new MediaError("Unknown conversion tool.", 404);
  if (!mergeEnabled)
    throw new MediaError("The media processor is not installed.", 503);
  const extension = path
    .extname(filename || "")
    .slice(1)
    .toLowerCase();
  if (!profile.accept.includes(extension))
    throw new MediaError(
      `Choose a ${profile.accept.map((e) => e.toUpperCase()).join(", ")} file for this converter.`,
      415,
    );
  const limit = Math.min(maxBytes, MAX),
    declared = Number(request.headers["content-length"]);
  if (!Number.isSafeInteger(declared) || declared < 16 || declared > limit)
    throw new MediaError(
      "Upload a non-empty file up to 100 MiB with a known size.",
      413,
    );
  if (
    !Number.isFinite(start) ||
    start < 0 ||
    start > 24 * 3600 ||
    !Number.isFinite(duration) ||
    duration < 1 ||
    duration > 30
  )
    throw new MediaError(
      "GIF start must be within 24 hours and duration between 1 and 30 seconds.",
    );
  if (running >= 2 || reserved + 2 * limit > 400 * 1024 * 1024)
    throw new MediaError(
      "The media processor is busy or its temporary storage is full. Please retry shortly.",
      429,
    );
  running++;
  reserved += 2 * limit;
  let folder,
    allocation = 2 * limit,
    released = false;
  const cleanup = async () => {
    if (released) return;
    released = true;
    if (folder) {
      for (const name of [`input.${extension}`, `output.${profile.extension}`])
        await fs.unlink(path.join(folder, name)).catch(() => {});
      await fs.rmdir(folder).catch(() => {});
    }
    reserved -= allocation;
  };
  try {
    await cleanupOld();
    folder = await fs.mkdtemp(path.join(directory, "job-"));
    const input = path.join(folder, `input.${extension}`),
      output = path.join(folder, `output.${profile.extension}`);
    const handle = await fs.open(input, "wx", 0o600);
    let count = 0,
      prefix = Buffer.alloc(0);
    try {
      for await (const chunk of request) {
        if (signal?.aborted) throw new MediaError("Upload cancelled.", 499);
        count += chunk.length;
        if (count > limit)
          throw new MediaError("File exceeds the 100 MiB limit.", 413);
        if (prefix.length < 16)
          prefix = Buffer.concat([
            prefix,
            chunk.subarray(0, 16 - prefix.length),
          ]);
        await handle.writeFile(chunk);
      }
    } finally {
      await handle.close();
    }
    if (count !== declared)
      throw new MediaError("The upload was interrupted.", 400);
    const mov =
        prefix.length >= 8 &&
        ["ftyp", "moov", "mdat", "wide", "free"].includes(
          prefix.toString("ascii", 4, 8),
        ),
      ebml = prefix
        .subarray(0, 4)
        .equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]));
    if (!(["mp4", "mov"].includes(extension) ? mov : ebml))
      throw new MediaError(
        "The file contents do not match the selected video format.",
        415,
      );
    const args = [
      "-nostdin",
      "-hide_banner",
      "-loglevel",
      "error",
      "-max_alloc",
      "67108864",
      "-protocol_whitelist",
      "file,pipe",
      "-format_whitelist",
      "mov,matroska,webm",
      "-threads",
      "2",
      ...(tool === "mp4-to-gif" ? ["-ss", String(start)] : []),
      "-i",
      input,
      "-map_metadata",
      "-1",
      "-threads",
      "2",
    ];
    if (profile.extension === "mp3")
      args.push("-map", "0:a:0", "-vn", "-c:a", "libmp3lame", "-q:a", "2");
    else if (profile.extension === "gif")
      args.push(
        "-map",
        "0:v:0",
        "-an",
        "-t",
        String(duration),
        "-vf",
        "fps=12,scale=w='min(640,iw)':h=-2:force_divisible_by=2,split[s0][s1];[s0]palettegen=max_colors=128[p];[s1][p]paletteuse",
        "-loop",
        "0",
      );
    else
      args.push(
        "-map",
        "0:v:0",
        "-map",
        "0:a:0?",
        "-vf",
        "scale=w='min(1920,iw)':h='min(1080,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2",
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-crf",
        "23",
        "-pix_fmt",
        "yuv420p",
        "-c:a",
        "aac",
        "-b:a",
        "160k",
        "-movflags",
        "+faststart",
      );
    args.push("-fs", String(limit), output);
    await exec(ffmpegPath, args, {
      windowsHide: true,
      timeout: 180000,
      maxBuffer: 65536,
      signal,
    });
    const size = (await fs.stat(output)).size;
    if (size < 16 || size >= limit)
      throw new MediaError(
        "The converted file is empty or exceeds the output size limit.",
        413,
      );
    await fs.unlink(input);
    reserved -= allocation - size;
    allocation = size;
    return {
      title: path.basename(filename, `.${extension}`).slice(0, 140),
      source: profile.name,
      formats: [
        {
          id: "converted",
          label: profile.extension.toUpperCase(),
          extension: profile.extension,
          mime: profile.mime,
          size,
          localFile: output,
        },
      ],
      cleanup,
    };
  } catch (error) {
    await cleanup();
    if (error instanceof MediaError) throw error;
    throw new MediaError(
      signal?.aborted
        ? "Conversion cancelled."
        : "Conversion failed. The file may be damaged, lack the required video/audio track, or exceed the processing time limit.",
      422,
    );
  } finally {
    running--;
  }
}
