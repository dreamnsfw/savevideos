import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { randomBytes } from "node:crypto";
import { MediaError } from "./security.js";
import { detectMediaType } from "./media.js";
const directory = fileURLToPath(new URL("../.runtime/media/", import.meta.url));
const maxCacheBytes = 256 * 1024 * 1024;
let reserved = 0;
async function inventory() {
  await fs.mkdir(directory, { recursive: true });
  const names = (await fs.readdir(directory)).filter((n) =>
    /^[a-f0-9]{64}\.mp4$/.test(n),
  );
  const entries = await Promise.all(
    names.map(async (n) => {
      const file = path.join(directory, n);
      let stat;
      try {
        stat = await fs.lstat(file);
      } catch (e) {
        if (e.code === "ENOENT") return null;
        throw e;
      }
      return {
        file,
        size: stat.size,
        modified: stat.mtimeMs,
        isFile: stat.isFile(),
      };
    }),
  );
  return entries.filter(Boolean);
}
export async function cleanupExpiredMedia() {
  for (const item of await inventory()) {
    if (item.isFile && Date.now() - item.modified > 10 * 60 * 1000)
      await fs.unlink(item.file).catch(() => {});
  }
}
const cleanupTimer = setInterval(
  () => cleanupExpiredMedia().catch(() => {}),
  60000,
);
cleanupTimer.unref();
export async function cacheMediaReader(
  readNext,
  { maxBytes = 32 * 1024 * 1024, expectedBytes = null, signal } = {},
) {
  const limit = Math.min(maxBytes, 32 * 1024 * 1024);
  if (
    expectedBytes !== null &&
    (!Number.isSafeInteger(expectedBytes) ||
      expectedBytes > limit ||
      expectedBytes <= 0)
  )
    throw new MediaError(
      "This browser-source file exceeds the download size limit.",
      413,
    );
  await cleanupExpiredMedia();
  const used = (await inventory()).reduce((n, f) => n + f.size, 0);
  if (used + reserved + limit > maxCacheBytes)
    throw new MediaError(
      "The temporary media cache is full. Please try again later.",
      429,
    );
  reserved += limit;
  const file = path.join(directory, randomBytes(32).toString("hex") + ".mp4");
  let handle,
    count = 0,
    prefix = Buffer.alloc(0);
  try {
    handle = await fs.open(file, "wx", 0o600);
    for (;;) {
      if (signal?.aborted)
        throw new MediaError("The request was cancelled.", 499);
      const part = await readNext();
      const chunk = part.bytes;
      count += chunk.length;
      if (count > limit)
        throw new MediaError(
          "This browser-source file exceeds the download size limit.",
          413,
        );
      if (prefix.length < 16) {
        prefix = Buffer.concat([prefix, chunk.subarray(0, 16 - prefix.length)]);
        if (prefix.length >= 16 && detectMediaType(prefix) !== "mp4")
          throw new MediaError(
            "The browser source did not return an MP4 file.",
            502,
          );
      }
      let offset = 0;
      while (offset < chunk.length) {
        const written = await handle.write(
          chunk,
          offset,
          chunk.length - offset,
        );
        offset += written.bytesWritten;
      }
      if (part.eof) break;
    }
    if (
      count < 16 ||
      detectMediaType(prefix) !== "mp4" ||
      (expectedBytes !== null && count !== expectedBytes)
    )
      throw new MediaError("The browser media response was incomplete.", 502);
    await handle.close();
    handle = null;
    return {
      file,
      size: count,
      cleanup: () => fs.unlink(file).catch(() => {}),
    };
  } catch (e) {
    await handle?.close().catch(() => {});
    await fs.unlink(file).catch(() => {});
    throw e;
  } finally {
    reserved -= limit;
  }
}
