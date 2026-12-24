import { MediaError, validateMediaUrl } from "./security.js";
import { runExtractor, extractorInstalled } from "./extractor.js";
import { mergeEnabled } from "./merge.js";
export function youtubeThumbnail(raw) {
  return `https://i.ytimg.com/vi/${new URL(canonicalYouTubeUrl(raw)).searchParams.get("v")}/hqdefault.jpg`;
}
export function youtubeHlsFallback(info, format, canonical, maxBytes) {
  if (!format.merge || format.audioOnly) return null;
  const original = info.formats?.find((f) => f.url === format.audioUrl);
  const language = original?.language || info.language;
  if (!language) return null;
  const candidates = (info.formats || []).filter((f) => {
    if (
      f.protocol !== "m3u8_native" ||
      f.ext !== "mp4" ||
      f.has_drm ||
      !/^[\w.@-]+$/.test(f.format_id || "")
    )
      return false;
    try {
      validateMediaUrl(f.url, [], ["googlevideo.com"]);
      return true;
    } catch {
      return false;
    }
  });
  const video = candidates.find(
    (f) =>
      f.height === format.height &&
      /^avc1/.test(f.vcodec || "") &&
      f.acodec === "none",
  );
  const audio = candidates
    .filter((f) => f.vcodec === "none" && f.language === language)
    .sort(
      (a, b) =>
        (b.language_preference || 0) - (a.language_preference || 0) ||
        Number(/original/i.test(b.format_note || "")) -
          Number(/original/i.test(a.format_note || "")) ||
        (b.abr || 0) - (a.abr || 0) ||
        b.format_id.localeCompare(a.format_id, undefined, { numeric: true }),
    )[0];
  if (!video || !audio) return null;
  return {
    height: format.height,
    mime: "video/mp4",
    extension: "mp4",
    storageBudget:
      format.videoBytes > 0 && format.audioBytes > 0
        ? Math.min(
            maxBytes,
            Math.ceil((format.videoBytes + format.audioBytes) * 1.3),
          )
        : maxBytes,
    networkPolicy: {
      allowedHosts: [
        "www.youtube.com",
        "youtube.com",
        "www.youtube-nocookie.com",
        "i.ytimg.com",
        "jnn-pa.googleapis.com",
      ],
      allowedSuffixes: ["googlevideo.com"],
    },
    segmented: {
      canonical: canonicalYouTubeUrl(canonical),
      extractor: "youtube",
      ids: [video.format_id, audio.format_id],
    },
  };
}
export function selectAdaptiveFormats(info, maxBytes) {
  const valid = (f) => {
    try {
      validateMediaUrl(f.url, [], ["googlevideo.com"]);
    } catch {
      return false;
    }
    return (
      f.protocol === "https" &&
      !f.has_drm &&
      !f.fragments &&
      (!f.filesize ||
        (Number.isSafeInteger(f.filesize) && f.filesize < maxBytes))
    );
  };
  const audio = selectYouTubeAudio(info, maxBytes);
  if (!audio) return [];
  const heights = new Set();
  return (info.formats || [])
    .filter(
      (f) =>
        valid(f) &&
        f.ext === "mp4" &&
        /^avc1/.test(f.vcodec || "") &&
        f.acodec === "none" &&
        Number.isFinite(f.height) &&
        f.height <= 2160 &&
        (!f.filesize ||
          !audio.filesize ||
          f.filesize + audio.filesize < maxBytes),
    )
    .sort((a, b) => b.height - a.height)
    .filter((f) => {
      if (heights.has(f.height)) return false;
      heights.add(f.height);
      return true;
    })
    .slice(0, 8)
    .map((f, i) => ({
      id: `youtube-hd-${i}`,
      url: f.url,
      audioUrl: audio.url,
      videoBytes:
        Number.isSafeInteger(f.filesize) && f.filesize > 0 ? f.filesize : null,
      audioBytes:
        Number.isSafeInteger(audio.filesize) && audio.filesize > 0
          ? audio.filesize
          : null,
      merge: true,
      label: `MP4 · ${f.height}p · Video + audio`,
      height: f.height,
      extension: "mp4",
      mime: "video/mp4",
      size: null,
      networkPolicy: { allowedHosts: [], allowedSuffixes: ["googlevideo.com"] },
    }));
}
export const youtubeEnabled = extractorInstalled;
export function selectYouTubeAudio(info, maxBytes) {
  return (info.formats || [])
    .filter((f) => {
      try {
        validateMediaUrl(f.url, [], ["googlevideo.com"]);
      } catch {
        return false;
      }
      return (
        f.protocol === "https" &&
        f.ext === "m4a" &&
        f.vcodec === "none" &&
        f.acodec &&
        f.acodec !== "none" &&
        !f.has_drm &&
        !f.fragments &&
        (!f.filesize ||
          (Number.isSafeInteger(f.filesize) && f.filesize < maxBytes))
      );
    })
    .sort((a, b) => {
      const original = (f) =>
        /\boriginal\b/i.test(f.format_note || "") ||
        f.language_preference >= 10;
      return (
        Number(original(b)) - Number(original(a)) ||
        (b.language_preference ?? -10) - (a.language_preference ?? -10) ||
        Number(b.language === info.language) -
          Number(a.language === info.language) ||
        Number(/\bDRC\b/.test(a.format_note || "")) -
          Number(/\bDRC\b/.test(b.format_note || "")) ||
        (b.abr || 0) - (a.abr || 0) ||
        (b.filesize || 0) - (a.filesize || 0)
      );
    })[0];
}
function audioLanguageLabel(audio) {
  let name = audio.language || "";
  try {
    if (name)
      name =
        new Intl.DisplayNames(["en"], { type: "language" }).of(name) || name;
  } catch {}
  const original =
    /\boriginal\b/i.test(audio.format_note || "") ||
    audio.language_preference >= 10;
  return name ? ` · ${name}${original ? " (original)" : ""}` : "";
}
export function canonicalYouTubeUrl(raw) {
  let u;
  try {
    u = new URL(raw);
  } catch {
    throw new MediaError("Enter a valid YouTube video URL.");
  }
  if (
    u.protocol !== "https:" ||
    u.username ||
    u.password ||
    u.port ||
    ![
      "youtube.com",
      "www.youtube.com",
      "m.youtube.com",
      "music.youtube.com",
      "youtu.be",
      "www.youtu.be",
    ].includes(u.hostname)
  )
    throw new MediaError("Enter a public HTTPS YouTube video URL.");
  const id = u.hostname.endsWith("youtu.be")
    ? u.pathname.slice(1)
    : u.pathname === "/watch"
      ? u.searchParams.get("v")
      : /^\/(?:shorts|embed)\/([\w-]{11})\/?$/.exec(u.pathname)?.[1];
  if (!/^[\w-]{11}$/.test(id || ""))
    throw new MediaError(
      "Use a single YouTube video URL. Playlists and channels are not supported.",
    );
  return `https://www.youtube.com/watch?v=${id}`;
}
export function isYouTubeInput(raw) {
  try {
    return [
      "youtube.com",
      "www.youtube.com",
      "m.youtube.com",
      "music.youtube.com",
      "youtu.be",
      "www.youtu.be",
    ].includes(new URL(raw).hostname);
  } catch {
    return false;
  }
}
export function selectYouTubeFormats(info, maxBytes) {
  if (
    !info ||
    info.is_live ||
    info.live_status === "is_live" ||
    !Array.isArray(info.formats)
  )
    throw new MediaError(
      "Live streams and unavailable videos are not supported.",
    );
  const candidates = info.formats
    .filter((f) => {
      if (
        f.protocol !== "https" ||
        f.ext !== "mp4" ||
        !f.vcodec ||
        !f.acodec ||
        f.vcodec === "none" ||
        f.acodec === "none" ||
        f.has_drm ||
        f.fragments
      )
        return false;
      if (
        f.filesize &&
        (!Number.isSafeInteger(f.filesize) || f.filesize > maxBytes)
      )
        return false;
      try {
        validateMediaUrl(f.url, [], ["googlevideo.com"]);
        return true;
      } catch {
        return false;
      }
    })
    .sort((a, b) => (b.height || 0) - (a.height || 0));
  const seen = new Set();
  return candidates
    .filter((f) => {
      if (seen.has(f.height)) return false;
      seen.add(f.height);
      return true;
    })
    .slice(0, 3)
    .map((f, i) => ({
      id: `youtube-${i}`,
      url: f.url,
      label: `MP4${Number.isFinite(f.height) ? " · " + f.height + "p" : ""} · Video + audio`,
      height: Number.isFinite(f.height) ? f.height : null,
      extension: "mp4",
      mime: "video/mp4",
      size: Number.isSafeInteger(f.filesize) ? f.filesize : null,
      networkPolicy: { allowedHosts: [], allowedSuffixes: ["googlevideo.com"] },
    }));
}
export function selectYouTubeQualities(candidates) {
  const available = candidates
    .filter((format) => Number.isFinite(format.height) && format.height > 0)
    .sort((a, b) => b.height - a.height);
  const preferred = available.filter((format) => format.height >= 300);
  return preferred.length ? preferred : available.slice(0, 1);
}
export async function extractYouTube(
  raw,
  { maxBytes, signal, onDiagnostic } = {},
) {
  const canonical = canonicalYouTubeUrl(raw);
  const info = await runExtractor(canonical, {
    extractor: "youtube",
    source: "YouTube",
    signal,
    onDiagnostic,
    allowedHosts: [
      "www.youtube.com",
      "youtube.com",
      "www.youtube-nocookie.com",
      "i.ytimg.com",
      "jnn-pa.googleapis.com",
    ],
    allowedSuffixes: ["googlevideo.com"],
  });
  const combined = selectYouTubeFormats(info, maxBytes);
  const formats = selectYouTubeQualities([
    ...combined,
    ...(mergeEnabled
      ? selectAdaptiveFormats(info, maxBytes).filter(
          (f) => !combined.some((c) => c.height === f.height),
        )
      : []),
  ]);
  const audio = mergeEnabled && selectYouTubeAudio(info, maxBytes);
  if (audio)
    formats.push({
      id: "youtube-mp3",
      url: audio.url,
      merge: true,
      audioOnly: true,
      audioBytes:
        Number.isSafeInteger(audio.filesize) && audio.filesize > 0
          ? audio.filesize
          : null,
      duration: Number.isFinite(info.duration) ? info.duration : null,
      label: `Audio · MP3${audioLanguageLabel(audio)}`,
      extension: "mp3",
      mime: "audio/mpeg",
      size: null,
      networkPolicy: { allowedHosts: [], allowedSuffixes: ["googlevideo.com"] },
    });
  if (!formats.length)
    throw new MediaError(
      "This video has no available combined MP4 stream within the size limit. Separate streams and protected content are not supported.",
      422,
    );
  for (const format of formats) {
    const fallback = youtubeHlsFallback(info, format, canonical, maxBytes);
    if (fallback) format.hlsFallback = fallback;
  }
  return {
    title: String(info.title || "YouTube video").slice(0, 180),
    source: "YouTube",
    duration: Number.isFinite(info.duration) ? info.duration : null,
    thumbnail: youtubeThumbnail(canonical),
    formats,
  };
}
