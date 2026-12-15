import { runExtractor } from "../server/extractor.js";
import {
  providers,
  canonicalProviderUrl,
  selectProviderFormats,
} from "../server/providers.js";
import fs from "node:fs/promises";
const samples = {
  vimeo: "https://vimeo.com/1084537",
  dailymotion: "https://www.dailymotion.com/video/x89eyek",
  pinterest: "https://www.pinterest.com/pin/664281013778109217/",
  reddit:
    "https://www.reddit.com/r/aww/comments/90bu6w/heat_index_was_110_degrees_so_we_offered_him_a/",
  facebook: "https://www.facebook.com/radiokicksfm/videos/3676516585958356/",
  vk: "https://vk.com/video-1_456239316",
};
const report = { timestamp: new Date().toISOString(), sources: [] };
for (const group of [
  Object.entries(samples).slice(0, 3),
  Object.entries(samples).slice(3),
]) {
  const results = await Promise.allSettled(
    group.map(async ([key, url]) => {
      const p = providers[key],
        diagnostics = [];
      try {
        const info = await runExtractor(canonicalProviderUrl(url, key), {
          extractor: p.extractor,
          source: p.name,
          allowedHosts: p.hosts,
          allowedSuffixes: p.suffixes,
          onDiagnostic: (d) => diagnostics.push(d),
        });
        return {
          key,
          url,
          status: "METADATA",
          title: info.title,
          duration: info.duration,
          formats: info.formats?.map(
            ({ format_id, protocol, ext, vcodec, acodec, height }) => ({
              format_id,
              protocol,
              ext,
              vcodec,
              acodec,
              height,
            }),
          ),
          progressive: selectProviderFormats(info, p, 104857600).length,
        };
      } catch (e) {
        return { key, url, status: "ERROR", message: e.message, diagnostics };
      }
    }),
  );
  for (const r of results)
    report.sources.push(
      r.status === "fulfilled"
        ? r.value
        : { status: "ERROR", message: String(r.reason) },
    );
}
await fs.writeFile(
  "audit/provider-probe.json",
  JSON.stringify(report, null, 2),
);
console.log(JSON.stringify(report, null, 2));
