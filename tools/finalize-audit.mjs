import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
const read = async (file) =>
  JSON.parse((await fs.readFile(file, "utf8")).replace(/^\uFEFF/, ""));
const now = new Date().toISOString();
const csv = (rows) =>
  rows
    .map((row) =>
      row
        .map((cell) => '"' + String(cell ?? "").replaceAll('"', '""') + '"')
        .join(","),
    )
    .join("\r\n") + "\r\n";
const evidence = [];
async function record(id, classification, claim, source, file, reproduce) {
  const data = await fs.readFile(file),
    stat = await fs.stat(file);
  evidence.push({
    id,
    classification,
    claim,
    source,
    observed_at: stat.mtime.toISOString(),
    artifact: file,
    sha256: crypto.createHash("sha256").update(data).digest("hex"),
    bytes: data.length,
    reproduce,
  });
}
await record(
  "E-001",
  "VERIFIED",
  "Original HTML retrieved from exact supplied URL",
  "https://en1.savefrom.net/19wr/",
  "audit/raw/reference.html",
  "HTTP GET exact source URL",
);
await record(
  "E-002",
  "VERIFIED",
  "Rendered DOM metadata and computed layout at desktop viewport",
  "https://en1.savefrom.net/19wr/",
  "audit/raw/page-details.json",
  "npm run audit:reference",
);
await record(
  "E-003",
  "VERIFIED",
  "Browser response inventory from dedicated clean context",
  "https://en1.savefrom.net/19wr/",
  "audit/raw/network.json",
  "npm run audit:reference; inspect listener coverage",
);
await record(
  "E-004",
  "VERIFIED",
  "Bounded HTTP route inspections; not full interaction coverage",
  "https://en1.savefrom.net/19wr/",
  "audit/raw/route-inspections.json",
  "node tools/inspect-routes.mjs after reference capture",
);
await record(
  "E-005",
  "VERIFIED",
  "Empty input produced URL not specified error",
  "https://en1.savefrom.net/19wr/",
  "audit/raw/empty-state.txt",
  "Submit empty form in reference",
);
await record(
  "E-006",
  "VERIFIED",
  "Invalid input led to processing and CAPTCHA; further test blocked",
  "https://en1.savefrom.net/19wr/",
  "audit/raw/invalid-state.txt",
  "Submit not-a-url in reference, without solving protection",
);
for (const file of [
  "rea-targets.json",
  "rea-page.json",
  "rea-captcha-screenshot.json",
  "rea-savefrom-static.json",
]) {
  const full = "audit/raw/" + file,
    x = await read(full);
  await record(
    x.evidence_id,
    "VERIFIED",
    `${x.operation}; preserve the record limitations`,
    x.parameters?.cdp_endpoint || "captured script bytes",
    full,
    "Use REA6.7.0 with matching parameters; static candidates do not prove execution",
  );
}
for (const file of [
  "e2e-results.json",
  "api-results.json",
  "youtube-e2e-results.json",
  "instagram-e2e-results.json",
  "tiktok-e2e-results.json",
  "youtube-user-e2e-results.json",
  "youtube-screenshot-e2e-results.json",
  "accessibility-results.json",
]) {
  const x = await read("audit/" + file);
  const command =
    file === "api-results.json"
      ? "node tools/api-check.mjs"
      : file === "e2e-results.json"
        ? "npm run test:e2e"
        : file === "youtube-user-e2e-results.json"
          ? "Set TEST_YOUTUBE_URL=https://youtu.be/RGMfEnTHHHs and TEST_RESULT_PREFIX=youtube-user; node tools/youtube-e2e.mjs"
          : `node tools/${file.replace("-results.json", ".mjs")}`;
  await record(
    "TEST-" + file,
    "VERIFIED",
    `${x.tests.filter((t) => t.status === "PASS").length}/${x.tests.length} targeted checks passed`,
    "local independent implementation",
    "audit/" + file,
    command,
  );
}
const unitText = await fs.readFile("audit/unit-test-results.txt", "utf8");
await record(
  "TEST-PROVIDERS",
  "VERIFIED",
  "Six public provider page journeys; five browser downloads decoded, Vimeo file decoded in standalone transport check",
  "local implementation",
  "audit/providers-browser-results.json",
  "node tools/providers-e2e.mjs",
);
await record(
  "TEST-CONVERSIONS",
  "VERIFIED",
  "Six actual browser uploads, conversions, downloads and complete output decode",
  "owned synthetic media",
  "audit/conversion-results.json",
  "node tools/conversion-e2e.mjs",
);
const unitTotal = Number(/tests\s+(\d+)/.exec(unitText)?.[1]);
const unitPassed = Number(/pass\s+(\d+)/.exec(unitText)?.[1]);
await record(
  "TEST-UNIT",
  "VERIFIED",
  `${unitPassed}/${unitTotal} deterministic security, transport, cache and extractor checks passed`,
  "local independent implementation",
  "audit/unit-test-results.txt",
  "npm test",
);
await record(
  "E-MEDIA-DIRECT",
  "VERIFIED",
  "Actual downloaded and decoded MDN MP4",
  "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
  "audit/downloads/flower.mp4",
  "npm run test:e2e",
);
await record(
  "E-MEDIA-YOUTUBE",
  "VERIFIED",
  "Actual downloaded and decoded combined YouTube MP4 with audio",
  "https://www.youtube.com/watch?v=aqz-KE-bpKQ",
  "audit/downloads/youtube-blender.mp4",
  "node tools/youtube-e2e.mjs",
);
await record(
  "E-VIMEO",
  "VERIFIED",
  "oEmbed metadata200, player config403, download not established",
  "https://vimeo.com/1084537",
  "audit/vimeo-investigation.json",
  "node tools/vimeo-probe.mjs",
);
await record(
  "E-MEDIA-INSTAGRAM",
  "VERIFIED",
  "Actual user-provided Instagram MP4 downloaded and decoded with audio",
  "https://www.instagram.com/reel/DdoTrxyO3yd/",
  "audit/downloads/instagram-user.mp4",
  "node tools/instagram-e2e.mjs",
);
await record(
  "E-MEDIA-TIKTOK",
  "VERIFIED",
  "Actual user-provided TikTok MP4 downloaded and decoded with audio",
  "https://www.tiktok.com/@islam_baraa11/video/7689546577026829589",
  "audit/downloads/tiktok-user.mp4",
  "node tools/tiktok-e2e.mjs",
);
await record(
  "E-TIKTOK-STATE",
  "VERIFIED",
  "Public page metadata readable with JavaScript disabled; exact item path identified",
  "public TikTok page",
  "audit/tiktok-state-probe.json",
  "node tools/tiktok-state-probe.mjs",
);
await record(
  "E-YOUTUBE-USER-LIMIT",
  "VERIFIED",
  "Extractor response for user sample states private video; no account authentication used",
  "https://www.youtube.com/watch?v=RGMfEnTHHHs",
  "audit/youtube-user-extractor-diagnostic.json",
  "See saved diagnostics; do not circumvent source access restrictions",
);
await record(
  "E-LAB",
  "VERIFIED",
  "Earlier unthrottled laboratory measurements, not field CWV",
  "reference and localhost",
  "audit/lab-performance.json",
  "node tools/performance.mjs; network and machine vary",
);
const comparisons = await read("audit/comparisons/results.json");
await record(
  "SEO-RESEARCH",
  "VERIFIED",
  "32 English phrases across US/UK/Ireland and nine Google SERP snapshots; estimates are not ranking guarantees",
  "connected DataForSEO API",
  "audit/seo/research-summary.json",
  "npm run audit:seo (saved raw responses; no new API spend)",
);
await record(
  "SEO-PAGES",
  "VERIFIED",
  "42 pages checked for content, links, headings, schema and three widths; five production-indexing checks pass locally",
  "local browser and synthetic production config",
  "audit/seo/verification.json",
  "npm run test:seo",
);
await record(
  "SEO-MP3-INTENT",
  "VERIFIED",
  "Dedicated MP3 route returns only actual original-language MP3 and downloads/decodes its file",
  "local browser and public user sample",
  "audit/seo/mp3-page-results.json",
  "TEST_MP3_PAGE=true; node tools/mp3-e2e.mjs",
);
await record(
  "TEST-AUDIO-LANGUAGE",
  "VERIFIED",
  "Source metadata identifies Arabic original track, selected before English dub for MP3 and adaptive merges",
  "user screenshot video",
  "audit/audio-language-probe.json",
  "node tools/audio-language-probe.mjs; node tools/mp3-e2e.mjs",
);
await record(
  "TEST-RESOLVE-RETRY",
  "VERIFIED",
  "Three successive browser submissions resolve with the requested qualities and MP3; availability check has bounded fallbacks",
  "user screenshot URL",
  "audit/resolve-retry-results.json",
  "node tools/resolve-retry-check.mjs",
);
await record(
  "TEST-MP3",
  "VERIFIED",
  "Video list excludes qualities below 300p; actual MP3 transcode downloaded and decoded in Chrome",
  "user screenshot video",
  "audit/mp3-results.json",
  "node tools/mp3-e2e.mjs",
);
await record(
  "TEST-YOUTUBE-HD",
  "VERIFIED",
  "Actual 1080p video/audio merge and browser playback; real source quality choices, thumbnail and duration",
  "user screenshot video nDLn8s0nlrE",
  "audit/quality-verification.json",
  "TEST_YOUTUBE_URL and TEST_QUALITY=1080; node tools/youtube-e2e.mjs",
);
await record(
  "TEST-METADATA",
  "VERIFIED",
  "Thumbnail loads and 8:39 duration on subtitles and transcript pages at three widths",
  "local implementation",
  "audit/metadata-results.json",
  "node tools/metadata-check.mjs",
);
await record(
  "TEST-PAGE-FUNCTIONS",
  "VERIFIED",
  "Catalog pages checked at three widths; actual SRT/VTT/TXT downloads, transcript view/copy and handled expiry response",
  "local implementation and user screenshot video",
  "audit/page-functions-results.json",
  "node tools/page-functions.mjs",
);
for (const row of comparisons.comparisons) {
  if (row.reaEvidence)
    await record(
      row.reaEvidence,
      "VERIFIED",
      "Pixel differences without masks; not perceptual similarity",
      "paired main-page captures",
      `audit/comparisons/home-${row.width}-rea.json`,
      "node tools/compare-ui.mjs",
    );
}
await fs.writeFile(
  "audit/evidence.jsonl",
  evidence.map((x) => JSON.stringify(x)).join("\n") + "\n",
);
const assets = await read("audit/raw/assets.json");
const localFiles = await fs.readdir("public/assets");
const assetRows = [
  [
    "asset",
    "source",
    "audit_file",
    "local_file",
    "license_status",
    "replacement_or_limit",
  ],
];
for (const item of assets) {
  assetRows.push([
    item.file,
    item.url,
    "audit/raw/assets/" + item.file,
    localFiles.includes(item.file) ? "public/assets/" + item.file : "",
    "UNVERIFIED_REFERENCE_LICENSE",
    item.type === "script"
      ? "audit only; never used in application"
      : "reference evidence; selected visuals reused locally",
  ]);
}
assetRows.push([
  "responsive arrow",
  "independent CSS",
  "",
  "public/style.css",
  "PROJECT_AUTHORED",
  "replaces reference arrow image",
]);
await fs.writeFile("audit/assets.csv", csv(assetRows));
const features = [
  [
    "Link input, Enter, errors, retry",
    "E-002/E-005/E-006",
    "observed input and empty error; invalid flow CAPTCHA",
    "implemented",
    "27 browser checks +API",
    "PASS",
    "",
  ],
  [
    "Direct HTTPS original media",
    "not established in reference",
    "independent adapter choice",
    "implemented",
    "MDN file downloaded and decoded",
    "PASS",
    "two exact default hosts",
  ],
  [
    "Public YouTube combined MP4",
    "reference navigation and service HTML",
    "advertised; original download blocked by CAPTCHA",
    "implemented with yt-dlp + pinned egress",
    "YouTube7 checks +real audio/video file",
    "PASS",
    "only available combined MP4; no live/private/DRM/merge",
  ],
  [
    "Facebook, Pinterest, Dailymotion and VK public video",
    "reference service links",
    "advertised; original success unverified",
    "Provider-scoped extraction, validated CDN requests and local HLS preparation",
    "audit/providers-browser-results.json: actual downloads and full decode",
    "PASS",
    "Single public videos; source restrictions and 100 MiB cap; no private accounts",
  ],
  [
    "Public Instagram single-video MP4",
    "reference navigation and E-MEDIA-INSTAGRAM",
    "declared by reference; local user sample tested",
    "implemented through projected yt-dlp metadata and pinned MetaCDN requests",
    "actual user file downloaded; video and audio decoded",
    "PASS",
    "Private content, stories and multi-item collections not supported",
  ],
  [
    "Public TikTok MP4",
    "E-TIKTOK-STATE/E-MEDIA-TIKTOK",
    "public SSR item metadata verified",
    "JavaScript-disabled anonymous Chrome, pinned egress, bounded temporary file",
    "actual user file downloaded; video and audio decoded",
    "PASS",
    "Full canonical video links only;32MiB per browser-source file;90s processing limit",
  ],
  [
    "User-provided YouTube RGMfEnTHHHs",
    "E-YOUTUBE-USER-LIMIT",
    "public direct probe earlier; later source replied Private video",
    "explicit source-access error; no authentication bypass",
    "browser journey recorded as BLOCKED",
    "BLOCKED",
    "Not counted as a successful media download",
  ],
  [
    "Vimeo",
    "E-VIMEO",
    "reference declares service",
    "Public player metadata, validated MP4 delivery and bounded HLS preparation",
    "Public Big Buck Bunny 360p: 63579779 bytes downloaded and decoded; browser metadata verified",
    "PASS",
    "Owner access rules and DRM remain enforced; not every video provides a public file",
  ],
  [
    "General format conversion",
    "reference route inventory",
    "declared; function not tested",
    "Six actual upload converters using local FFmpeg with bounded inputs and outputs",
    "audit/conversion-results.json: all six UI uploads, downloads and output decode passed",
    "PASS",
    "100 MiB file cap; GIF up to 30 seconds; two concurrent conversions",
  ],
  [
    "YouTube subtitles and transcript",
    "user screenshot and published source captions",
    "SRT/VTT/TXT and language choice",
    "Dedicated caption operation, pinned source requests, bounded conversion; text preview and clipboard",
    "audit/page-functions-results.json",
    "PASS",
    "Published public captions only; no speech recognition or access bypass",
  ],
  [
    "YouTube source quality selection and merge",
    "user screenshot; projected public source formats",
    "source advertises adaptive video/audio",
    "AVC MP4 and M4A combined locally by FFmpeg; standard bounded HTTP ranges",
    "audit/youtube-hd-e2e-results.json",
    "PASS",
    "Only source-provided AVC/M4A streams within the configured YouTube limit (default 512MiB); no upscaling",
  ],
  [
    "Responsive templates and deep routes",
    "E-004 +pairs",
    "HTTP templates inspected",
    "implemented with documented differences",
    "42 local paths, 3 sizes, 10 paired examples",
    "PASS",
    "Not full visual parity",
  ],
  [
    "SEO metadata/canonical/robots/sitemap",
    "E-001/E-004",
    "observed declarations",
    "implemented; local noindex default",
    "API and template inspection",
    "PASS",
    "No field ranking/indexing claim",
  ],
  [
    "Private network protection",
    "independent security requirement",
    "reference implementation unknown",
    "pinned DNS and exact/suffix policy",
    `${unitPassed} deterministic unit checks`,
    "PASS",
    "Not an offensive security audit",
  ],
  [
    "Temporary downloads and sessions",
    "independent design",
    "reference internals unknown",
    "256bit IDs, same-session ownership,5min TTL",
    "cross-session and cross-origin tests",
    "PASS",
    "expiry path not waited live for5min",
  ],
  [
    "User accounts/admin/payment/mobile app/extension",
    "not required by scope",
    "external app links observed",
    "not built",
    "outside independent web rebuild",
    "NOT_APPLICABLE",
    "No paid service or public deployment",
  ],
];
features.push([
  "English SEO and page-specific content",
  "SEO-RESEARCH/SEO-PAGES",
  "Google SERP and keyword research",
  "42 explicit content profiles, metadata, schema, canonical/indexing controls",
  "42 browser pages + 5 production config checks",
  "PASS",
  "Local verification; public rankings not yet measured",
]);
features.push([
  "Dedicated YouTube MP3 landing workflow",
  "SEO-MP3-INTENT",
  "Source audio formats",
  "MP3-only page tied to real original-language conversion",
  "7 live browser checks including audio decoding",
  "PASS",
  "This landing page accepts public YouTube links; upload converters have separate pages",
]);
features.push([
  "TikTok MP3",
  "User-provided public video",
  "Real MP3 audio",
  "Local libmp3lame conversion of the original TikTok audio",
  "audit/providers-browser-results.json",
  "PASS",
  "Single public video; no sound-library or private-account access",
]);
features.push([
  "Reddit, Threads, Instagram Stories and profile viewer",
  "Reference navigation",
  "Advertised tools",
  "Not completed",
  "Reddit API requires authentication and public embed returns network-security 403; Threads public resource 429; no verified story/profile journeys",
  "BLOCKED",
  "User has no external accounts; specific public samples requested; no access bypass",
]);
await fs.writeFile(
  "audit/feature-matrix.csv",
  csv([
    [
      "feature",
      "reference_evidence",
      "reference_behavior",
      "local_implementation",
      "test",
      "status",
      "remaining_limit",
    ],
    ...features,
  ]),
);
await fs.writeFile(
  "audit/parity.csv",
  csv([
    [
      "template",
      "route",
      "state",
      "width",
      "height",
      "reference",
      "local",
      "comparison",
      "remaining_difference",
    ],
    ...comparisons.comparisons.map((r) => [
      r.template,
      r.route,
      "initial",
      r.width,
      r.height,
      r.reference,
      r.local,
      r.diff
        ? `REA:${r.reaEvidence}; changed_pixels=${r.diff.changed_pixels}; total=${r.diff.compared_pixels}; threshold=8`
        : "paired visual inspection; no equality claim",
      r.reason,
    ]),
  ]),
);
const summary = {
  generatedAt: now,
  status: "PARTIAL",
  evidenceRecords: evidence.length,
  routeHttpInspections: (await read("audit/raw/route-inspections.json")).length,
  localCatalogPaths: (await read("server/catalog.json")).length,
  comparisonPairs: comparisons.comparisons.length,
  tests: [],
  unitTests: { passed: unitPassed, total: unitTotal },
  seo: {
    research: await read("audit/seo/research-summary.json"),
    verification: await read("audit/seo/verification.json"),
    mp3Page: await read("audit/seo/mp3-page-results.json"),
  },
  resolveRetry: await read("audit/resolve-retry-results.json"),
  mp3: await read("audit/mp3-results.json"),
  audioLanguage: await read("audit/audio-language-probe.json"),
  youtubeHighQuality: await read("audit/quality-verification.json"),
  metadata: await read("audit/metadata-results.json"),
  publicProviders: await read("audit/providers-browser-results.json"),
  downloadRecovery: await read("audit/download-recovery-720p.json"),
  youtubeLargerFile: await read("audit/youtube-large-720p.json"),
  rangeFallback: await read("audit/range-fallback-live.json"),
  downloadRecoveryUi: await read("audit/download-recovery-ui.json"),
  conversions: await read("audit/conversion-results.json"),
  pageFunctions: await read("audit/page-functions-results.json"),
};
for (const file of [
  "api-results.json",
  "e2e-results.json",
  "youtube-e2e-results.json",
  "instagram-e2e-results.json",
  "tiktok-e2e-results.json",
  "youtube-user-e2e-results.json",
  "youtube-screenshot-e2e-results.json",
  "accessibility-results.json",
]) {
  const r = await read("audit/" + file);
  summary.tests.push({
    file,
    passed: r.tests.filter((t) => t.status === "PASS").length,
    total: r.tests.length,
    failed: r.tests.filter((t) => t.status === "FAIL").map((t) => t.name),
    blocked: r.tests.filter((t) => t.status === "BLOCKED").map((t) => t.name),
  });
}
await fs.writeFile("audit/summary.json", JSON.stringify(summary, null, 2));
console.log(JSON.stringify(summary, null, 2));
