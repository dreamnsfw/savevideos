// A page's operation is explicit; a subtitle or audio page must never return video.
import { conversionForPage } from "./conversion.js";
export function pageSource(path) {
  if (path === "/" || path === "/19wr/") return null;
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
  if (/reddit-video-downloader|threads-downloader|instagram-stories|instagram-viewer/.test(path)) return "video";
  if (
    /27-tiktok-mp3|download-from-pinterest|11-how-to-download-vimeo|9-how-to-download-facebook|10-how-to-download-dailymotion|7-how-to-download-vk/.test(
      path,
    )
  )
    return "video";
  if (/113-youtube-transcript/.test(path)) return "transcript";
  if (/114-youtube-subtitles/.test(path)) return "subtitles";
  if (
    /27-tiktok-mp3|convert|mp4-to|mov-to|mkv-to|webm-to|instagram-stories|instagram-viewer|facebook|dailymotion|vimeo|vk-music|reddit|pinterest|threads/.test(
      path,
    )
  )
    return "unavailable";
  if (path === "/" || path === "/19wr/") return "video";
  if (/youtube|ssyoutube|instagram|tiktok/.test(path)) return "video";
  return "information";
}
