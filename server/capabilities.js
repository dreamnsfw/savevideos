// A page's operation is explicit; a subtitle or audio page must never return video.
import { conversionForPage } from "./conversion.js";
export function pageSource(path) {
  if (path === "/") return null;
  for (const source of [
    "youtube",
    "instagram",
    "tiktok",
    "facebook",
    "dailymotion",
    "vimeo",
    "vk",
    "reddit",
    "pinterest",
    "threads",
  ])
    if (path.includes(source)) return source;
  return null;
}
export function pageOperation(path) {
  if (conversionForPage(path)) return "convert";
  if (path === "/youtube-transcript/") return "transcript";
  if (path === "/youtube-subtitles/") return "subtitles";
  if (path === "/" || pageSource(path)) return "video";
  return "information";
}
export function audioPage(path) {
  return path === "/youtube-music-downloader/" || path === "/tiktok-to-mp3/";
}
