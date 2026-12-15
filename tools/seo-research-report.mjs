import fs from "node:fs/promises";
import { seoPages, links } from "../server/seo-pages.js";
const read = async (file) => JSON.parse(await fs.readFile(file, "utf8"));
const countries = {
  2840: "United States",
  2826: "United Kingdom",
  2372: "Ireland",
};
const records = [];
let visibleCost = 0;
for (const [code, country] of Object.entries(countries)) {
  const raw = await read(`audit/seo/keywords-full-${code}.json`);
  visibleCost += raw.response.cost || 0;
  for (const task of raw.response.tasks || [])
    for (const item of task.result || [])
      records.push({
        country,
        location_code: Number(code),
        keyword: item.keyword,
        search_volume: item.search_volume ?? null,
        cpc: item.cpc ?? null,
        ads_competition: item.competition ?? null,
        observedAt: raw.collectedAt,
        months: item.monthly_searches,
      });
}
const map = new Map([
  [links.home, "online video downloader"],
  [links.youtube, "youtube video downloader"],
  [links.mp3, "youtube to mp3"],
  [links.mp4, "youtube to mp4"],
  [links.shorts, "youtube shorts downloader"],
  [links.instagram, "instagram video downloader"],
  [links.reels, "instagram reels downloader"],
  [links.tiktok, "tiktok video downloader"],
  [links.ttmp4, "tiktok downloader"],
  [links.subtitles, "youtube subtitle downloader"],
  [links.transcript, "youtube transcript"],
]);
const csv = (rows) =>
  rows
    .map((row) =>
      row
        .map((value) => '"' + String(value ?? "").replaceAll('"', '""') + '"')
        .join(","),
    )
    .join("\r\n") + "\r\n";
await fs.writeFile(
  "audit/seo/keyword-metrics.csv",
  csv([
    [
      "country",
      "keyword",
      "estimated_monthly_search_volume",
      "cpc",
      "google_ads_competition",
      "observed_at",
    ],
    ...records.map((r) => [
      r.country,
      r.keyword,
      r.search_volume,
      r.cpc,
      r.ads_competition,
      r.observedAt,
    ]),
  ]),
);
const pageMap = [...seoPages.values()].map((p) => ({
  path: p.path,
  title: p.title,
  heading: p.heading,
  description: p.description,
  canonical: p.canonical,
  eligible: p.eligible,
  primaryKeyword: map.get(p.path) || null,
  usVolume:
    records.find(
      (r) => r.location_code === 2840 && r.keyword === map.get(p.path),
    )?.search_volume ?? null,
  ukVolume:
    records.find(
      (r) => r.location_code === 2826 && r.keyword === map.get(p.path),
    )?.search_volume ?? null,
  ieVolume:
    records.find(
      (r) => r.location_code === 2372 && r.keyword === map.get(p.path),
    )?.search_volume ?? null,
}));
await fs.writeFile(
  "audit/seo/page-keyword-map.csv",
  csv([
    [
      "path",
      "primary_keyword",
      "US_estimate",
      "UK_estimate",
      "IE_estimate",
      "index_eligible",
      "canonical",
      "title",
      "description",
    ],
    ...pageMap.map((p) => [
      p.path,
      p.primaryKeyword,
      p.usVolume,
      p.ukVolume,
      p.ieVolume,
      p.eligible,
      p.canonical,
      p.title,
      p.description,
    ]),
  ]),
);
const files = (await fs.readdir("audit/seo")).filter(
  (f) => f.startsWith("serp-") && f.endsWith(".json"),
);
const serp = [];
for (const file of files) {
  const raw = await read("audit/seo/" + file);
  serp.push({
    file,
    keyword: raw.keyword,
    location_code: raw.location_code,
    status: raw.response.status_code,
    organic: (raw.response.items || [])
      .filter((i) => i.type === "organic")
      .map((i) => ({ rank: i.rank_group, title: i.title, url: i.url })),
    related: (raw.response.items || [])
      .filter((i) => i.type === "related_searches")
      .flatMap((i) => i.items || []),
  });
}
const report = {
  generatedAt: new Date().toISOString(),
  language: "English only",
  markets: countries,
  keywordCount: new Set(records.map((r) => r.keyword)).size,
  countryKeywordRecords: records.length,
  googleSerpSnapshots: serp.length,
  visibleCostForFullVolumeRequests: visibleCost,
  costNote:
    "This is the sum returned by the three saved full-schema keyword requests, not total account spend. Earlier optimized responses and SERP requests are additional calls.",
  metricCaveats: [
    "Google Ads search-volume estimates are not guaranteed traffic.",
    "Google Ads competition measures advertisers, not organic SEO difficulty.",
    "Missing values are unknown, never zero.",
    "Similar keyword variants may share grouped estimates; do not sum them as unique users.",
    "Ireland is one European English-language market, not all Europe.",
    "Snapshot ranks belong to the recorded keyword, country, device and time.",
  ],
  pageMap,
  serp,
};
await fs.writeFile(
  "audit/seo/research-summary.json",
  JSON.stringify(report, null, 2),
);
console.log(
  JSON.stringify(
    {
      keywords: report.keywordCount,
      marketKeywordRows: records.length,
      serpSnapshots: serp.length,
      pages: pageMap.length,
    },
    null,
    2,
  ),
);
