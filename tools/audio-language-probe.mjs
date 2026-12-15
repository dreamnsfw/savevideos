import { runExtractor } from "../server/extractor.js";
import fs from "node:fs/promises";
import { selectYouTubeAudio } from "../server/youtube.js";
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
const report = {
  timestamp: new Date().toISOString(),
  language: info.language,
  tracks: info.formats
    .filter((f) => f.ext === "m4a")
    .map(
      ({
        format_id,
        language,
        language_preference,
        format_note,
        filesize,
        abr,
      }) => ({
        format_id,
        language,
        language_preference,
        format_note,
        filesize,
        abr,
      }),
    ),
};
const selected = selectYouTubeAudio(info, 104857600);
report.selected = {
  format_id: selected.format_id,
  language: selected.language,
  format_note: selected.format_note,
  language_preference: selected.language_preference,
};
await fs.writeFile(
  "audit/audio-language-probe.json",
  JSON.stringify(report, null, 2),
);
console.log(JSON.stringify(report, null, 2));
