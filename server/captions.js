import https from "node:https";
import { canonicalYouTubeUrl, youtubeThumbnail } from "./youtube.js";
import { runExtractor } from "./extractor.js";
import {
  MediaError,
  resolveMediaTarget,
  validateMediaUrl,
} from "./security.js";

const hosts = ["www.youtube.com", "youtube.com"];
export function captionFormats(info, transcript = false) {
  const formats = [];
  for (const [automatic, tracks] of [
    [false, info.subtitles],
    [true, info.automatic_captions],
  ]) {
    for (const [language, entries] of Object.entries(tracks || {})
      .slice(0, 250)
      .sort(
        ([a], [b]) => Number(b.endsWith("-orig")) - Number(a.endsWith("-orig")),
      )) {
      if (!Array.isArray(entries) || !/^[\w.-]{1,40}$/.test(language)) continue;
      const track = entries.find((item) => {
        try {
          return (
            item.ext === "json3" &&
            validateMediaUrl(item.url, hosts).pathname === "/api/timedtext"
          );
        } catch {
          return false;
        }
      });
      if (!track) continue;
      for (const extension of transcript ? ["txt"] : ["srt", "vtt", "txt"]) {
        formats.push({
          id: `caption-${formats.length}`,
          url: track.url,
          language: `${language}${automatic ? " (auto-generated)" : ""}`,
          extension,
          mime: extension === "vtt" ? "text/vtt" : "text/plain",
          label: extension.toUpperCase(),
          size: null,
          caption: true,
        });
      }
    }
  }
  return formats;
}
export async function extractCaptions(
  raw,
  { signal, transcript = false } = {},
) {
  const info = await runExtractor(canonicalYouTubeUrl(raw), {
    extractor: "youtube",
    source: "YouTube",
    signal,
    captions: true,
    allowedHosts: [
      ...hosts,
      "www.youtube-nocookie.com",
      "i.ytimg.com",
      "jnn-pa.googleapis.com",
    ],
    allowedSuffixes: ["googlevideo.com"],
  });
  const formats = captionFormats(info, transcript);
  if (!formats.length)
    throw new MediaError(
      "No public captions are available for this video. Try a video with published subtitles.",
      422,
    );
  return {
    title: String(info.title || "YouTube captions").slice(0, 180),
    source: "YouTube captions",
    duration: Number.isFinite(info.duration) ? info.duration : null,
    thumbnail: youtubeThumbnail(raw),
    formats,
  };
}
export function renderCaptions(data, extension, timestamps = false) {
  if (!data || !Array.isArray(data.events))
    throw new MediaError("The source returned invalid captions.", 502);
  const cues = data.events
    .filter(
      (e) =>
        Number.isFinite(e.tStartMs) && e.tStartMs >= 0 && Array.isArray(e.segs),
    )
    .map((e) => ({
      start: e.tStartMs,
      end:
        e.tStartMs +
        Math.max(1, Number.isFinite(e.dDurationMs) ? e.dDurationMs : 2000),
      text: e.segs
        .map((s) => String(s.utf8 || ""))
        .join("")
        .replace(/[\u0000-\u0008\u000b-\u001f]/g, "")
        .trim(),
    }))
    .filter((e) => e.text);
  if (!cues.length)
    throw new MediaError("The source returned empty captions.", 422);
  if (extension === "txt") return cues.map((e) => {
    if (!timestamps) return e.text;
    const n = Math.floor(e.start / 1000);
    const stamp = [Math.floor(n / 3600), Math.floor(n / 60) % 60, n % 60]
      .map(v => String(v).padStart(2, "0")).join(":");
    return `[${stamp}] ${e.text}`;
  }).join("\n") + "\n";
  if (!["srt", "vtt"].includes(extension))
    throw new MediaError("Unsupported caption format.");
  const stamp = (n) => {
    n = Math.round(n);
    return `${String(Math.floor(n / 3600000)).padStart(2, "0")}:${String(Math.floor(n / 60000) % 60).padStart(2, "0")}:${String(Math.floor(n / 1000) % 60).padStart(2, "0")}${extension === "srt" ? "," : "."}${String(n % 1000).padStart(3, "0")}`;
  };
  const safe = (text) =>
    text
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replace(/\n\s*\n/g, "\n");
  return (
    (extension === "vtt" ? "WEBVTT\n\n" : "") +
    cues
      .map(
        (e, i) =>
          `${i + 1}\n${stamp(e.start)} --> ${stamp(e.end)}\n${safe(e.text)}\n`,
      )
      .join("\n")
  );
}
export async function downloadCaptions(format, signal, timestamps = false) {
  const timeout = AbortSignal.timeout(30000);
  const combined = signal ? AbortSignal.any([signal, timeout]) : timeout;
  let url = format.url;
  try {
    for (let redirect = 0; redirect <= 3; redirect++) {
      const target = await resolveMediaTarget(url, { allowedHosts: hosts });
      if (target.url.pathname !== "/api/timedtext")
        throw new MediaError("Invalid caption source.");
      const response = await new Promise((resolve, reject) => {
        const request = https.get(
          target.url,
          {
            lookup: target.lookup,
            agent: false,
            signal: combined,
            headers: { "Accept-Encoding": "identity" },
          },
          resolve,
        );
        request.on("error", reject);
      });
      if ([301, 302, 303, 307, 308].includes(response.statusCode)) {
        response.resume();
        if (!response.headers.location)
          throw new MediaError("Invalid caption redirect.", 502);
        url = new URL(response.headers.location, target.url).href;
        continue;
      }
      if (response.statusCode !== 200) {
        response.resume();
        throw new MediaError(
          "Captions are unavailable from the source. Submit the video link again or try another video.",
          502,
        );
      }
      let size = 0;
      const chunks = [];
      for await (const chunk of response) {
        size += chunk.length;
        if (size > 2 * 1024 * 1024) {
          response.destroy();
          throw new MediaError("The captions exceed the 2 MB limit.", 413);
        }
        chunks.push(chunk);
      }
      let data;
      try {
        data = JSON.parse(Buffer.concat(chunks).toString("utf8"));
      } catch {
        throw new MediaError(
          "The source did not return readable captions.",
          502,
        );
      }
      return Buffer.from(renderCaptions(data, format.extension, timestamps));
    }
    throw new MediaError("Too many caption redirects.", 502);
  } catch (error) {
    if (error instanceof MediaError) throw error;
    throw new MediaError(
      combined.aborted
        ? "Caption request timed out or was cancelled."
        : "Unable to retrieve captions from the source.",
      combined.aborted ? 504 : 502,
    );
  }
}
