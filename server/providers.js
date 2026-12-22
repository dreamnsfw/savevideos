import { runExtractor } from "./extractor.js";
import { publicPost } from "./public-post.js";
import { MediaError, validateMediaUrl } from "./security.js";
export const providers = {
  threads: {
    name: "Threads",
    hosts: ["threads.net", "www.threads.net", "threads.com", "www.threads.com"],
    pattern: /^\/@[\w.]{1,30}\/post\/[\w-]{5,40}\/?$/,
    mediaHosts: ["cdninstagram.com", "fbcdn.net"],
    suffixes: ["cdninstagram.com", "fbcdn.net"],
  },
  facebook: {
    name: "Facebook",
    mediaHosts: ["fbcdn.net"],
    hosts: [
      "www.facebook.com",
      "facebook.com",
      "m.facebook.com",
      "web.facebook.com",
      "fb.watch",
    ],
    suffixes: ["facebook.com", "fbcdn.net"],
    extractor: "facebook.*",
    pattern:
      /^\/(?:watch\/?|video\.php|reel\/\d+\/?|share\/[rv]\/[\w-]+\/?|[^/]+\/videos\/(?:[^/]+\/)?\d+\/?)$/,
  },
  vimeo: {
    name: "Vimeo",
    hosts: ["vimeo.com", "www.vimeo.com", "player.vimeo.com"],
    suffixes: ["vimeo.com", "vimeocdn.com", "akamaized.net"],
    extractor: "Vimeo",
    pattern: /^\/(?:video\/)?\d+(?:\/[a-f0-9]+)?\/?$/,
  },
  dailymotion: {
    name: "Dailymotion",
    hosts: [
      "www.dailymotion.com",
      "dailymotion.com",
      "dai.ly",
      "geo.dailymotion.com",
    ],
    suffixes: ["dailymotion.com", "dmcdn.net", "dailymotioncdn.com"],
    extractor: "Dailymotion",
    pattern: /^\/(?:video\/)?[A-Za-z0-9]+(?:_[^/]*)?\/?$/,
  },
  reddit: {
    name: "Reddit",
    hosts: ["www.reddit.com", "reddit.com", "old.reddit.com", "v.redd.it"],
    suffixes: ["reddit.com", "redditmedia.com", "redd.it"],
    extractor: "Reddit",
    pattern:
      /^\/(?:r\/[^/]+\/|user\/[^/]+\/)?comments\/[A-Za-z0-9]+(?:\/[^/]*)?\/?$/,
  },
  pinterest: {
    name: "Pinterest",
    hosts: [
      "www.pinterest.com",
      "pinterest.com",
      "www.pinterest.co.uk",
      "www.pinterest.fr",
      "www.pinterest.de",
    ],
    suffixes: ["pinterest.com", "pinimg.com"],
    extractor: "Pinterest",
    pattern: /^\/pin\/(?:[\w-]+--)?\d+\/?$/,
  },
  vk: {
    name: "VK",
    hosts: ["vk.com", "www.vk.com", "vkvideo.ru", "www.vkvideo.ru"],
    suffixes: [
      "vk.com",
      "vkvideo.ru",
      "vkuser.net",
      "vkuseraudio.net",
      "vk-cdn.net",
      "userapi.com",
      "mycdn.me",
      "okcdn.ru",
    ],
    extractor: "VK",
    pattern: /^\/video-?\d+_\d+\/?$/,
  },
};
export function identifyProvider(raw) {
  try {
    const u = new URL(raw);
    if (directProvider(u)) return directProvider(u);
    return Object.entries(providers).find(([, p]) =>
      p.hosts.includes(u.hostname),
    )?.[0];
  } catch {
    return undefined;
  }
}
function directProvider(u) {
  if (!/\.mp4$/i.test(u.pathname)) return;
  if (u.hostname.endsWith(".vimeocdn.com")) return "vimeo";
  if (u.hostname.endsWith(".fbcdn.net")) return "facebook";
}
export function canonicalProviderUrl(raw, key = identifyProvider(raw)) {
  const p = providers[key];
  if (!p) throw new MediaError("Unsupported video source.");
  let u;
  try {
    u = new URL(raw);
  } catch {
    throw new MediaError("Enter a valid source URL.");
  }
  if (directProvider(u) === key && key) {
    return validateMediaUrl(
      raw,
      [],
      key === "vimeo" ? ["vimeocdn.com"] : ["fbcdn.net"],
    ).href;
  }
  if (
    u.protocol !== "https:" ||
    u.username ||
    u.password ||
    u.port ||
    !p.hosts.includes(u.hostname) ||
    !(u.hostname === "v.redd.it"
      ? /^\/[a-z0-9]{5,32}\/(?:DASH_\d+|[\w-]+)\.mp4$/i.test(u.pathname)
      : u.hostname === "fb.watch"
        ? /^\/[\w-]+\/?$/.test(u.pathname)
        : p.pattern.test(u.pathname))
  )
    throw new MediaError(
      `Use a single public HTTPS ${p.name} video URL, not a profile or collection.`,
    );
  if (
    key === "facebook" &&
    /^\/(?:watch\/?|video\.php)$/.test(u.pathname) &&
    !/^\d+$/.test(u.searchParams.get("v") || "")
  )
    throw new MediaError("The Facebook watch link must identify one video.");
  if (u.hostname === "v.redd.it") {
    u.hash = "";
    return u.href;
  }
  if (key === "dailymotion" && u.hostname === "dai.ly")
    return `https://www.dailymotion.com/video/${u.pathname.slice(1).replace(/\/$/, "")}`;
  if (key === "vimeo" && /^\/\d+\/?$/.test(u.pathname))
    return `https://player.vimeo.com/video/${u.pathname.match(/\d+/)[0]}${u.searchParams.has("h") ? "?h=" + encodeURIComponent(u.searchParams.get("h")) : ""}`;
  const query =
    key === "facebook" && u.searchParams.has("v")
      ? "?v=" + u.searchParams.get("v")
      : key === "vimeo" && u.searchParams.has("h")
        ? "?h=" + encodeURIComponent(u.searchParams.get("h"))
        : "";
  return u.origin + u.pathname + query;
}
export function videoQuality({ width, height }) {
  if (!height) return "";
  return Number.isSafeInteger(width) && width > 0 && width < height
    ? `${width}p · ${width}×${height}`
    : `${height}p`;
}
export function selectProviderFormats(info, p, maxBytes) {
  if (
    !info ||
    info.is_live ||
    info._type === "playlist" ||
    !Array.isArray(info.formats)
  )
    throw new MediaError(
      `Use one public ${p.name} video, not a collection or live stream.`,
      422,
    );
  const formats = info.formats
    .filter((f) => {
      if (
        f.protocol !== "https" ||
        f.ext !== "mp4" ||
        f.vcodec === "none" ||
        f.acodec === "none" ||
        f.has_drm ||
        (f.height && f.height < 300) ||
        f.filesize > maxBytes
      )
        return false;
      try {
        validateMediaUrl(f.url, p.hosts, p.suffixes);
        return true;
      } catch {
        return false;
      }
    })
    .sort((a, b) => (b.height || 0) - (a.height || 0));
  const seen = new Set();
  return formats
    .filter((f) => {
      const k = f.height || facebookTier(f, p) || "original";
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .slice(0, 6)
    .map((f, i) => ({
      id: `${p.name.toLowerCase()}-${i}`,
      url: f.url,
      label: `MP4 · ${videoQuality(f) || facebookTier(f, p) || "Original"}`,
      extension: "mp4",
      mime: "video/mp4",
      height: f.height || null,
      size: Number.isSafeInteger(f.filesize) ? f.filesize : null,
      networkPolicy: {
        allowedHosts: p.hosts,
        allowedSuffixes: p.suffixes,
        ...(p.name === "VK" ? { mediaProfile: "vk" } : {}),
      },
    }));
}
function facebookTier(f, p) {
  return p === providers.facebook && /^(sd|hd)$/i.test(f.format_id)
    ? f.format_id.toUpperCase()
    : "";
}
export function facebookTracks(info, canonical, maxBytes) {
  const p = providers.facebook;
  const tracks = info.formats.filter((f) => {
    if (
      f.protocol !== "https" ||
      f.has_drm ||
      !/^[\w.-]+$/.test(f.format_id || "") ||
      f.filesize > maxBytes
    )
      return false;
    try {
      validateMediaUrl(f.url, p.hosts, p.suffixes);
      return true;
    } catch {
      return false;
    }
  });
  const audio = tracks.find(
    (f) => f.vcodec === "none" && f.acodec !== "none" && f.ext === "m4a",
  );
  if (!audio) return [];
  const seen = new Set();
  return tracks
    .filter(
      (f) =>
        f.ext === "mp4" &&
        f.acodec === "none" &&
        f.vcodec !== "none" &&
        f.height >= 300 &&
        f.width >= 300 &&
        (f.filesize || 0) + (audio.filesize || 0) <= maxBytes,
    )
    .sort((a, b) => b.height - a.height || (b.tbr || 0) - (a.tbr || 0))
    .filter((f) => {
      if (seen.has(f.height)) return false;
      seen.add(f.height);
      return true;
    })
    .slice(0, 6)
    .map((f) => ({
      id: "facebook-video-" + f.height,
      label: `MP4 · ${Math.min(f.width, f.height)}p · ${f.width}×${f.height} · Video + audio`,
      height: f.height,
      extension: "mp4",
      mime: "video/mp4",
      size: null,
      url: f.url,
      networkPolicy: { allowedHosts: p.hosts, allowedSuffixes: p.suffixes },
      segmented: {
        canonical,
        extractor: p.extractor,
        ids: [f.format_id, audio.format_id],
      },
    }));
}
export async function extractProvider(
  raw,
  { maxBytes, signal, onDiagnostic } = {},
) {
  const key = identifyProvider(raw),
    p = providers[key],
    canonical = canonicalProviderUrl(raw, key);
  let info;
  if (key === "threads") info = await publicPost(canonical, p, signal);
  else if (
    directProvider(new URL(canonical)) ||
    canonical.startsWith("https://v.redd.it/")
  )
    info = { formats: [{ url: canonical, protocol: "https", ext: "mp4" }] };
  else
    info = await runExtractor(canonical, {
      extractor: p.extractor,
      source: p.name,
      allowedHosts: p.hosts,
      allowedSuffixes: p.suffixes,
      signal,
      onDiagnostic,
    }).catch(async (error) => {
      if (key !== "facebook" || error.status !== 502 || signal?.aborted)
        throw error;
      return publicPost(canonical, p, signal).catch(() => {
        throw error;
      });
    });
  const formats = selectProviderFormats(info, p, maxBytes);
  if (key === "facebook")
    formats.push(...facebookTracks(info, canonical, maxBytes));
  if (canonical.startsWith("https://v.redd.it/") && formats.length)
    formats[0].label = "Original MP4 · may have no audio";
  if (!formats.length && !info.is_live && info._type !== "playlist") {
    const hls = (info.formats || []).filter((f) => {
      if (
        !(
          f.protocol === "m3u8_native" ||
          (key === "reddit" && f.protocol === "https")
        ) ||
        f.ext !== "mp4" ||
        f.has_drm ||
        typeof f.format_id !== "string" ||
        !/^[\w.@-]+$/.test(f.format_id)
      )
        return false;
      try {
        validateMediaUrl(f.url, p.hosts, p.suffixes);
        return true;
      } catch {
        return false;
      }
    });
    const audio = hls.find((f) => f.vcodec === "none" && f.acodec !== "none");
    const seen = new Set();
    for (const f of hls.sort((a, b) => (b.height || 0) - (a.height || 0))) {
      if (
        f.vcodec === "none" ||
        !(f.height >= 300) ||
        seen.has(f.height) ||
        (f.acodec === "none" && !audio)
      )
        continue;
      seen.add(f.height);
      formats.push({
        id: `${key}-hls-${formats.length}`,
        label: `MP4 · ${videoQuality(f)}`,
        extension: "mp4",
        mime: "video/mp4",
        height: f.height,
        size: null,
        url: f.url,
        networkPolicy: { allowedHosts: p.hosts, allowedSuffixes: p.suffixes },
        segmented: {
          canonical,
          extractor: p.extractor,
          ids:
            f.acodec === "none"
              ? [f.format_id, audio.format_id]
              : [f.format_id],
        },
      });
      if (formats.length >= 6) break;
    }
  }
  if (!formats.length)
    throw new MediaError(
      `No accessible complete MP4 stream was returned by ${p.name}.`,
      422,
    );
  return {
    title: String(info.title || p.name + " video").slice(0, 180),
    ...(key === "dailymotion" &&
    /^https:\/\/s\d+\.dmcdn\.net\/v\/[\w-]+\/x\d+$/.test(info.thumbnail)
      ? { thumbnail: info.thumbnail }
      : {}),
    source: p.name,
    duration: Number.isFinite(info.duration) ? info.duration : null,
    formats,
  };
}
