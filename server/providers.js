import { runExtractor } from "./extractor.js";
import { MediaError, validateMediaUrl } from "./security.js";
export const providers = {
  facebook: {
    name: "Facebook",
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
      /^\/(?:watch\/?|video\.php|reel\/\d+\/?|[^/]+\/videos\/(?:[^/]+\/)?\d+\/?)$/,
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
    hosts: ["www.reddit.com", "reddit.com", "old.reddit.com"],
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
    return Object.entries(providers).find(([, p]) =>
      p.hosts.includes(u.hostname),
    )?.[0];
  } catch {
    return undefined;
  }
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
  if (
    u.protocol !== "https:" ||
    u.username ||
    u.password ||
    u.port ||
    !p.hosts.includes(u.hostname) ||
    !p.pattern.test(u.pathname)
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
      const k = f.height || "original";
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .slice(0, 6)
    .map((f, i) => ({
      id: `${p.name.toLowerCase()}-${i}`,
      url: f.url,
      label: `MP4${f.height ? " · " + f.height + "p" : " · Original"}`,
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
export async function extractProvider(
  raw,
  { maxBytes, signal, onDiagnostic } = {},
) {
  const key = identifyProvider(raw),
    p = providers[key],
    canonical = canonicalProviderUrl(raw, key);
  const info = await runExtractor(canonical, {
    extractor: p.extractor,
    source: p.name,
    allowedHosts: p.hosts,
    allowedSuffixes: p.suffixes,
    signal,
    onDiagnostic,
  });
  const formats = selectProviderFormats(info, p, maxBytes);
  if (!formats.length && !info.is_live && info._type !== "playlist") {
    const hls = (info.formats || []).filter((f) => {
      if (
        f.protocol !== "m3u8_native" ||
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
        label: `MP4 · ${f.height}p`,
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
    source: p.name,
    duration: Number.isFinite(info.duration) ? info.duration : null,
    formats,
  };
}
