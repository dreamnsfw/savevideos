import { MediaError, validateMediaUrl } from "./security.js";
import { runExtractor, extractorInstalled } from "./extractor.js";
export const instagramEnabled =
  extractorInstalled && process.env.INSTAGRAM_ENABLED !== "false";
export function isInstagramInput(raw) {
  try {
    return ["www.instagram.com", "instagram.com"].includes(
      new URL(raw).hostname,
    );
  } catch {
    return false;
  }
}
export function canonicalInstagramUrl(raw) {
  let u;
  try {
    u = new URL(raw);
  } catch {
    throw new MediaError("Enter a valid Instagram video URL.");
  }
  const match = /^\/(reels?|p|tv)\/([A-Za-z0-9_-]{5,30})\/?$/.exec(u.pathname);
  const story = /^\/stories\/([\w.]{1,30})\/(\d{5,25})\/?$/.exec(u.pathname);
  if (
    u.protocol !== "https:" ||
    u.username ||
    u.password ||
    u.port ||
    !["www.instagram.com", "instagram.com"].includes(u.hostname) ||
    (!match && (!story || story[1] === "highlights"))
  )
    throw new MediaError(
      "Use a public Instagram Reel, video post or individual Story link with its numeric ID.",
    );
  if (story)
    return `https://www.instagram.com/stories/${story[1]}/${story[2]}/`;
  return `https://www.instagram.com/${match[1] === "reels" ? "reel" : match[1]}/${match[2]}/`;
}
export function selectInstagramFormats(info, maxBytes) {
  if (
    !info ||
    info.is_live ||
    info._type === "playlist" ||
    !Array.isArray(info.formats)
  )
    throw new MediaError(
      "Use a single public Instagram video, not a profile or collection.",
    );
  const seen = new Set();
  return info.formats
    .filter((f) => {
      if (
        f.protocol !== "https" ||
        f.ext !== "mp4" ||
        f.vcodec === "none" ||
        f.acodec === "none" ||
        f.has_drm ||
        f.fragments ||
        (f.filesize && f.filesize > maxBytes)
      )
        return false;
      try {
        validateMediaUrl(f.url, [], ["fbcdn.net", "cdninstagram.com"]);
      } catch {
        return false;
      }
      const height = Number.isFinite(f.height) ? f.height : null;
      if (seen.has(height)) return false;
      seen.add(height);
      return true;
    })
    .slice(0, 3)
    .map((f, i) => ({
      id: `instagram-${i}`,
      url: f.url,
      label: `MP4${Number.isFinite(f.height) ? " · " + f.height + "p" : " · Original"}`,
      extension: "mp4",
      mime: "video/mp4",
      size: Number.isSafeInteger(f.filesize) ? f.filesize : null,
      networkPolicy: {
        allowedHosts: [],
        allowedSuffixes: ["fbcdn.net", "cdninstagram.com"],
      },
    }));
}
export function instagramTitle(info) {
  const clean = (value) =>
    typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
  const title = clean(info.title);
  const caption = clean(info.description);
  const isGeneric =
    /^(?:video|photo|reel|story|post)(?: (?:by|from) .+)?$|^instagram(?: (?:video|reel|story|post)(?: (?:by|from) .+)?)?$/i;
  return Array.from(
    (title && !isGeneric.test(title) ? title : caption) || "Instagram video",
  )
    .slice(0, 180)
    .join("");
}
export async function extractInstagram(raw, { maxBytes, signal } = {}) {
  if (!instagramEnabled)
    throw new MediaError("Instagram extraction is not enabled.", 503);
  const canonical = canonicalInstagramUrl(raw);
  const info = await runExtractor(canonical, {
    extractor: canonical.includes("/stories/") ? "InstagramStory" : "Instagram",
    source: "Instagram",
    allowedHosts: ["www.instagram.com", "instagram.com", "i.instagram.com"],
    allowedSuffixes: ["fbcdn.net", "cdninstagram.com"],
    signal,
  });
  const formats = selectInstagramFormats(info, maxBytes);
  if (!formats.length)
    throw new MediaError(
      "No public progressive MP4 file is available for this post. Separate streams, private content and collections are not supported.",
      422,
    );
  let thumbnail;
  try {
    thumbnail = validateMediaUrl(
      info.thumbnail,
      [],
      ["fbcdn.net", "cdninstagram.com"],
    ).href;
  } catch {}
  return {
    title: instagramTitle(info),
    ...(thumbnail ? { thumbnail } : {}),
    source: "Instagram",
    duration: Number.isFinite(info.duration) ? info.duration : null,
    formats,
  };
}
