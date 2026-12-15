import { runExtractor } from "../server/extractor.js";
import { selectAdaptiveFormats } from "../server/youtube.js";
import { resolveMediaTarget } from "../server/security.js";
import https from "node:https";
const info = await runExtractor("https://www.youtube.com/watch?v=nDLn8s0nlrE", {
  extractor: "youtube",
  source: "YouTube",
  allowedHosts: [
    "www.youtube.com",
    "youtube.com",
    "www.youtube-nocookie.com",
    "i.ytimg.com",
    "jnn-pa.googleapis.com",
  ],
  allowedSuffixes: ["googlevideo.com"],
});
console.log(
  JSON.stringify(
    info.formats
      .filter((f) => f.ext === "mp4" || f.ext === "m4a")
      .map(({ height, filesize, acodec, vcodec, protocol }) => ({
        height,
        filesize,
        acodec,
        vcodec,
        protocol,
      })),
  ),
);
const format = selectAdaptiveFormats(info, 104857600).find(
  (f) => f.height === 1080,
);
for (const queryRange of [false, true]) {
  const url = new URL(format.url);
  if (queryRange) url.searchParams.set("range", "0-1048575");
  const start = Date.now();
  let count = 0;
  for (let redirect = 0; redirect <= 3; redirect++) {
    const target = await resolveMediaTarget(url.href, {
      allowedSuffixes: ["googlevideo.com"],
    });
    let location;
    await new Promise((resolve) => {
      const request = https.get(
        target.url,
        {
          lookup: target.lookup,
          agent: false,
          headers: { Range: "bytes=0-1048575" },
          signal: AbortSignal.timeout(15000),
        },
        (res) => {
          console.log(
            JSON.stringify({
              queryRange,
              status: res.statusCode,
              length: res.headers["content-length"],
              range: res.headers["content-range"],
            }),
          );
          location = res.headers.location;
          res.on("data", (c) => (count += c.length));
          res.on("end", resolve);
          res.on("error", resolve);
        },
      );
      request.on("error", resolve);
    });
    if (!location) break;
    url.href = new URL(location, url).href;
  }
  console.log(
    JSON.stringify({ queryRange, bytes: count, ms: Date.now() - start }),
  );
}
