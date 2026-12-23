import { inspectMedia } from "./media.js";
import { extractYouTube, isYouTubeInput } from "./youtube.js";
import { extractInstagram, isInstagramInput } from "./instagram.js";
import { extractTikTok, isTikTokInput } from "./tiktok.js";
import { inspectRangedMedia } from "./range-download.js";
import { MediaError } from "./security.js";
import { identifyProvider, extractProvider } from "./providers.js";
export function sourceKind(raw) {
  return isYouTubeInput(raw)
    ? "youtube"
    : isInstagramInput(raw)
      ? "instagram"
      : isTikTokInput(raw)
        ? "tiktok"
        : identifyProvider(raw);
}
export async function checkExtractedMedia(
  result,
  options,
  { inspect = inspectMedia, inspectRange = inspectRangedMedia } = {},
) {
  const candidates = [
    ...new Set([
      result.formats[0],
      result.formats.find((f) => !f.merge),
      result.formats.find((f) => f.audioOnly),
      ...result.formats,
    ]),
  ]
    .filter(Boolean)
    .slice(0, 3);
  let failure;
  for (const format of candidates) {
    if (options.signal?.aborted)
      throw new MediaError("The request was cancelled.", 499);
    if (format.localFile || format.segmented) return result;
    try {
      const probe = await (format.merge ? inspectRange : inspect)(format.url, {
        ...options,
        ...format.networkPolicy,
      });
      format.url = probe.url;
      if (!format.merge) format.size = probe.size;
      return result;
    } catch (error) {
      failure = error;
      if (error.status === 413)
        result.formats = result.formats.filter((f) => f !== format);
    }
  }
  throw (
    failure ||
    new MediaError("No downloadable media is available for this video.", 502)
  );
}
export async function resolveSource(raw, options) {
  if (options.audioOnly && !isYouTubeInput(raw) && !isTikTokInput(raw))
    throw new MediaError("Use a public YouTube video URL for MP3 audio.", 422);
  if (isYouTubeInput(raw) || isInstagramInput(raw) || isTikTokInput(raw)) {
    options.onStage?.("extract-formats");
    const result = await (
      isYouTubeInput(raw)
        ? extractYouTube
        : isInstagramInput(raw)
          ? extractInstagram
          : extractTikTok
    )(raw, options);
    if (options.audioOnly) {
      result.formats = result.formats.filter((f) => f.extension === "mp3");
      if (!result.formats.length)
        throw new MediaError(
          "MP3 audio is not available for this source. Use a public YouTube video.",
          422,
        );
    }
    // Probe adaptive streams through the same bounded Range transport used to
    // download them. A temporary failure on one quality must not hide all others.
    options.onStage?.("probe-media");
    return checkExtractedMedia(result, options);
  }
  if (identifyProvider(raw))
    return checkExtractedMedia(await extractProvider(raw, options), options);
  const metadata = await inspectMedia(raw, options);
  let title;
  try {
    title = decodeURIComponent(new URL(metadata.url).pathname.split("/").pop());
  } catch {}
  return {
    title: (title || metadata.filename).slice(0, 180),
    source: metadata.hostname,
    formats: [
      {
        id: "original",
        url: metadata.url,
        label: `${metadata.extension.toUpperCase()} · Original`,
        extension: metadata.extension,
        mime: metadata.mime,
        size: metadata.size,
        networkPolicy: {
          allowedHosts: options.allowedHosts,
          allowedSuffixes: [],
        },
      },
    ],
  };
}
