export const web = "https://www.savevideos.us";
export const local = "http://127.0.0.1:3000";
export const paths = new Map([
  ["video", "/youtube-video-downloader/"],
  ["audio", "/youtube-music-downloader/"],
  ["captions", "/youtube-subtitles/"],
  ["text", "/youtube-transcript/"],
]);
export function videoId(raw) {
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:" || u.port || u.username || u.password)
      return null;
    let id;
    if (["youtu.be", "www.youtu.be"].includes(u.hostname))
      id = u.pathname.slice(1);
    if (
      [
        "youtube.com",
        "www.youtube.com",
        "m.youtube.com",
        "music.youtube.com",
      ].includes(u.hostname)
    )
      id =
        u.pathname === "/watch"
          ? u.searchParams.get("v")
          : /^\/(?:embed|shorts)\/([\w-]{11})\/?$/.exec(u.pathname)?.[1];
    return /^[\w-]{11}$/.test(id || "") ? id : null;
  } catch {
    return null;
  }
}
export function destination(raw, tool, target) {
  const id = videoId(raw);
  if (!id || !paths.has(tool) || !["web", "local"].includes(target))
    return null;
  return (
    (target === "local" ? local : web) + paths.get(tool) + "#youtube=" + id
  );
}
