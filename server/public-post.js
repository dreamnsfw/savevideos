import https from "node:https";
import {
  MediaError,
  resolveMediaTarget,
  validateMediaUrl,
} from "./security.js";

// Read only explicitly published video metadata from the post itself.
function* metaTags(html) {
  for (const [tag] of html.matchAll(/<meta\s[^>]{1,8192}>/gi)) {
    const attrs = Object.fromEntries(
      [...tag.matchAll(/([\w:-]+)\s*=\s*(["'])(.*?)\2/gs)].map((m) => [
        m[1].toLowerCase(),
        m[3],
      ]),
    );
    yield attrs;
  }
}
export function publicVideo(html, suffixes) {
  for (const attrs of metaTags(html)) {
    if (!/^og:video(?::secure_url|:url)?$/i.test(attrs.property || attrs.name))
      continue;
    const raw = attrs.content?.replace(/&(?:amp|#38|#x26);/gi, "&");
    try {
      const u = validateMediaUrl(raw, [], suffixes);
      if (!/\.(m3u8|mpd)$/i.test(u.pathname)) return u.href;
    } catch {}
  }
}
export function publicPostTitle(html) {
  for (const { property, name, content } of metaTags(html)) {
    if ((property || name)?.toLowerCase() === "og:title" && content?.trim())
      return content
        .replace(
          /&(?:amp|quot|apos|#39|lt|gt);/g,
          (entity) =>
            ({
              "&amp;": "&",
              "&quot;": '"',
              "&apos;": "'",
              "&#39;": "'",
              "&lt;": "<",
              "&gt;": ">",
            })[entity],
        )
        .trim();
  }
}
export async function publicPost(url, provider, signal) {
  const timeout = AbortSignal.timeout(12000);
  const stop = signal ? AbortSignal.any([signal, timeout]) : timeout;
  for (let i = 0; i < 4; i++) {
    const target = await resolveMediaTarget(url, {
      allowedHosts: provider.hosts,
    });
    const res = await new Promise((resolve, reject) =>
      https
        .get(
          target.url,
          {
            lookup: target.lookup,
            agent: false,
            signal: stop,
            headers: { Accept: "text/html", "User-Agent": "SaveVideos/1.0" },
          },
          resolve,
        )
        .on("error", reject),
    );
    try {
      if (
        [301, 302, 303, 307, 308].includes(res.statusCode) &&
        res.headers.location
      ) {
        url = new URL(res.headers.location, target.url).href;
        if (!provider.pattern.test(new URL(url).pathname)) break;
        continue;
      }
      if (
        res.statusCode !== 200 ||
        !/^text\/html/i.test(res.headers["content-type"] || "")
      )
        break;
      let html = "";
      res.setEncoding("utf8");
      for await (const chunk of res) {
        html += chunk;
        if (html.length > 2097152 || /<\/head>/i.test(chunk)) break;
      }
      const media = publicVideo(html, provider.mediaHosts);
      if (media)
        return {
          title: publicPostTitle(html),
          formats: [{ protocol: "https", url: media, ext: "mp4" }],
        };
      break;
    } finally {
      res.destroy();
    }
  }
  throw new MediaError(
    "No public video file was published for this post. Use an accessible single video link.",
    422,
  );
}
