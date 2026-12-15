import fs from "node:fs/promises";
import { MediaError } from "./security.js";
export function preparationBudget(format, maxBytes) {
  const known = (n) => Number.isSafeInteger(n) && n > 0 && n <= maxBytes;
  if (!known(format.audioBytes)) return maxBytes;
  if (format.audioOnly) {
    const output =
      Number.isFinite(format.duration) && format.duration > 0
        ? Math.min(maxBytes, Math.ceil(format.duration * 40000) + 1024 * 1024)
        : maxBytes;
    return Math.max(format.audioBytes, output);
  }
  if (
    !known(format.videoBytes) ||
    format.videoBytes + format.audioBytes > maxBytes
  )
    return maxBytes;
  return format.videoBytes + format.audioBytes;
}
export async function ensureTemporarySpace(
  directory,
  maxBytes,
  statfs = fs.statfs,
) {
  const stats = await statfs(directory);
  // The bounded input tracks and the output coexist until transfer completes.
  if (stats.bavail * stats.bsize < maxBytes * 2 + 16 * 1024 * 1024)
    throw new MediaError(
      "The server disk has insufficient free space to prepare this file. Free disk space and retry the download.",
      507,
    );
}
