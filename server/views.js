import fs from "node:fs";
import { createHash } from "node:crypto";
import { pageOperation, pageSource } from "./capabilities.js";
import { mergeEnabled } from "./merge.js";
import { extractorInstalled } from "./extractor.js";
import { tiktokEnabled as installedTikTok } from "./tiktok.js";
import { instagramEnabled as installedInstagram } from "./instagram.js";
import { applySeo } from "./seo.js";
export const escape = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const inventory = new Map(
  JSON.parse(
    fs.readFileSync(new URL("./catalog.json", import.meta.url), "utf8"),
  ).map((route) => [route.path, route]),
);
export const routes = inventory;
const appVersion = createHash("sha256")
  .update(fs.readFileSync(new URL("../public/app.js", import.meta.url)))
  .digest("hex")
  .slice(0, 16);
const paths = {
  youtube: "/youtube-video-downloader/",
  facebook: "/facebook-video-downloader/",
  instagram: "/instagram-video-downloader/",
  tiktok: "/tiktok-video-downloader/",
  how: "/how-to/",
  install: "/browser-downloader/",
  terms: "/terms/",
  privacy: "/privacy-policy/",
  faq: "/faq/",
};
const groups = [
  [
    "TikTok",
    [
      ["TikTok Video Downloader", "tiktok", paths.tiktok],
      ["TikTok to MP4", "tiktok", "/tiktok-to-mp4/"],
      ["TikTok MP3", "tiktok", "/tiktok-to-mp3/"],
    ],
  ],
  [
    "YouTube",
    [
      ["YouTube Video", "youtube", paths.youtube],
      ["YouTube MP3", "youtube", "/youtube-music-downloader/"],
      ["YouTube MP4", "youtube", "/youtube-to-mp4/"],
      ["YouTube Shorts", "youtube", "/youtube-shorts-downloader/"],
    ],
  ],
  [
    "Instagram",
    [
      ["Instagram Video", "instagram", paths.instagram],
      ["Instagram Reels", "instagram", "/instagram-reels-downloader/"],
      ["Instagram Video Viewer", "instagram", "/instagram-viewer/"],
      [
        "Instagram Stories",
        "instagram",
        "/instagram-stories-downloader/",
      ],
    ],
  ],
  [
    "More platforms",
    [
      ["Facebook", "facebook", paths.facebook],
      [
        "Dailymotion",
        "dailymotion",
        "/dailymotion-video-downloader/",
      ],
      ["Vimeo", "vimeo", "/vimeo-video-downloader/"],
      ["VK", "vk", "/vk-video-downloader/"],

      ["Reddit", "reddit", "/reddit-video-downloader/"],
      ["Pinterest", "pinterest", "/pinterest-video-downloader/"],
      ["Threads", "threads", "/threads-downloader/"],
    ],
  ],
  [
    "File converters",
    [
      ["MP4 Converter", "mp3", "/mp4-converter/"],
      ["MP4 to MP3", "convert-mp3", "/mp4-to-mp3/"],
      ["MOV to MP4", "convert-mov", "/mov-to-mp4/"],
      ["MP4 to GIF", "convert-gif", "/mp4-to-gif/"],
      ["MKV to MP4", "convert-mkv", "/mkv-to-mp4/"],
      ["WEBM to MP4", "convert-webm", "/webm-to-mp4/"],
    ],
  ],
  [
    "Captions & transcripts",
    [
      ["YouTube Transcript", "yt-transcript", "/youtube-transcript/"],
      [
        "YouTube Subtitles",
        "yt-subtitles",
        "/youtube-subtitles/",
      ],
    ],
  ],
];
function siteFooter() {
  const sections = [
    ["Downloaders", [paths.youtube, paths.tiktok, paths.instagram, paths.facebook, "/tools/"]],
    ["Tools", ["/youtube-music-downloader/", "/tiktok-to-mp3/", "/mp4-to-mp3/", "/youtube-subtitles/", "/youtube-transcript/"]],
    ["Help", [paths.how, paths.install, paths.faq, "/browser-guide/", "/contact/", "/api-guide/"]],
    ["About", [paths.terms, paths.privacy, "/eula/", "/webmasters/", "/advertising/"]],
  ];
  return `<footer class="footer"><div class="content">
    <a class="footer-brand" href="/"><img src="/assets/savevideos-mark.svg" alt="" width="36" height="36">SaveVideos</a>
    <nav aria-label="Footer">${sections.map(([title, urls]) =>
      `<section><h2>${title}</h2>${urls.map(url =>
        `<a href="${url}">${url === paths.install ? "SaveVideos Helper" : escape(routes.get(url).label.replace(/mp3/i, "MP3"))}</a>`).join("")}</section>`
    ).join("")}</nav></div></footer>`;
}
function deviceGuides() {
  return `<nav class="device-guides" aria-label="Device guides">
    <h2>Browser and device guides</h2>
    <a href="/browser-downloader/">Browser downloads</a>
    <a href="/android-downloader/">Android downloads</a>
    <a href="/youtube-downloader-iphone/">YouTube on iPhone</a>
    <a href="/youtube-downloader-android/">YouTube on Android</a>
    <a href="/ssyoutube/">YouTube link shortcuts</a>
  </nav>`;
}
function directory(available) {
  const cards = groups
    .map(([name, tools]) => {
      const links = tools.filter(([, , url]) => available(url));
      if (!links.length) return "";
      const branded = ["YouTube","TikTok","Instagram"].includes(name);
      const icon = branded ? links[0][1] : name === "File converters" ? "mp3" : name === "More platforms" ? "video" : "yt-subtitles";
      return `<section class="tool-group"><h3><img src="/assets/${icon}.svg" width="34" height="34" alt="">${escape(name)}</h3>${links.map((item) => tile(item, available)).join("")}</section>`;
    })
    .join("");
  return `<div class="directory-title"><h2 id="all-resources">Browse tools</h2><a href="/tools/">All tools</a></div><div class="tool-directory">${cards}</div>`;
}
function relatedTools(path, available) {
  const source = pageSource(path);
  if (!source) return "";
  const group = groups.find(([, tools]) =>
    tools.some(([, , url]) => url === path),
  );
  const samePlatform = ["youtube", "tiktok", "instagram"].includes(source);
  const items = samePlatform
    ? groups.flatMap(([, tools]) => tools.filter(([, , url]) => pageSource(url) === source))
    : group?.[1] || [];
  const links = items.filter(([, , url]) => available(url));
  if (links.length < 2) return "";
  const title = samePlatform ? { youtube: "YouTube", tiktok: "TikTok", instagram: "Instagram" }[source] + " tools" : "More platforms";
  return `<nav class="tool-switch" aria-label="${title}">${links.map(([name, icon, url]) => {
    const label = name === "TikTok Video Downloader" ? "TikTok Video" :
      name === "Instagram Video Viewer" ? "Instagram Viewer" : name;
    return `<a href="${url}"${url === path ? ' aria-current="page"' : ""}><img src="/assets/${samePlatform ? source : icon}.svg" alt="" width="26" height="26"><span>${escape(label)}</span></a>`;
  }).join("")}</nav>`;
}
const tile = ([name, icon, url], routeAvailable) =>
  `<a class="service" href="${url}"><img src="/assets/${icon}.svg" alt="" width="32" height="32"><span>${escape(name)}${routeAvailable(url) ? "" : '<small class="service-availability">Not available</small>'}</span></a>`;
const faq = [
  [
    "How can I download a video via a URL?",
    "Paste a direct HTTPS link to a media file from an enabled source, then choose Download. After the link is checked, use the download button to save the original file.",
  ],
  [
    "Which sources are available in this build?",
    "Direct media files hosted on the enabled domains listed above are available. The platform pages are preserved from the reference navigation; social platform extraction is not connected in this build.",
  ],
  [
    "Can I change the video quality or convert formats?",
    "This build downloads the original source format. It does not convert or upscale media. Only an actual available format is shown.",
  ],
  [
    "Why does a link fail?",
    "The host may not be enabled, the link may have expired, or it may point to a web page rather than a supported media file. Private, restricted and protected content is not supported.",
  ],
];
function instructions() {
  return `<section class="instructions" id="how-to"><h2>How to Download a Video Online</h2><div class="steps">${[
    [
      "1",
      "Copy the media link",
      "Copy a direct HTTPS link from an enabled media source.",
    ],
    [
      "2",
      "Paste the link",
      "Paste it into the field above and select Download.",
    ],
    [
      "3",
      "Save the original file",
      "Check the available format, then save the file to your device.",
    ],
  ]
    .map(
      ([n, t, p]) =>
        `<article><span class="step-number">${n}</span><h3>${t}</h3><p>${p}</p></article>`,
    )
    .join(
      "",
    )}</div><p class="sample"><a href="/#try-sample" id="sample-link">Try a short public-domain sample</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/video" target="_blank" rel="noopener noreferrer">Sample source: MDN</a></p></section>`;
}
function faqs() {
  return `<section id="faq"><h2>Frequently Asked Questions</h2>${faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join("")}</section>`;
}
const contactPath = "/contact/";
function pageKind(route, home) {
  if (home) return "home";
  if (
    route.path === paths.terms ||
    route.path === paths.privacy ||
    /eula|privacy|terms/i.test(route.path)
  )
    return "legal";
  if (route.path === contactPath) return "contact";
  if (route.path === paths.faq) return "faq";
  if (route.path === paths.install || route.path === "/android-downloader/")
    return "install";
  if (/convert|mp4-to|mov-to|mkv-to|webm-to/i.test(route.path))
    return "converter";
  if (route.path === paths.how) return "how";
  return "service";
}
const toolIntros = {
  "/": "Paste a public video link to save video or audio to your device.",
  "/youtube-video-downloader/": "Paste a YouTube link to save a video as MP4 or audio as MP3.",
  "/youtube-music-downloader/": "Paste a YouTube link to save the audio as an MP3 file.",
  "/youtube-subtitles/": "Find available caption languages and download SRT, VTT or TXT files.",
  "/youtube-transcript/": "Read, copy or download published captions with optional timestamps.",
  "/youtube-to-mp4/": "Choose an available resolution and save the video with sound.",
  "/youtube-shorts-downloader/": "Paste a link to one Short to save the video or its audio.",
  "/ssyoutube/": "Paste the original YouTube link without editing the address.",
  "/youtube-downloader-iphone/": "Save a public video in Safari and find it in the Files app.",
  "/youtube-downloader-android/": "Save a video or audio file to Downloads on your Android device.",
  "/tiktok-video-downloader/": "Paste the full link to a public TikTok post to save the video.",
  "/tiktok-to-mp4/": "Save a public TikTok video with its available soundtrack.",
  "/tiktok-to-mp3/": "Extract the audio from a public TikTok video as MP3.",
  "/instagram-video-downloader/": "Paste a public Instagram post or Reel link to save the video.",
  "/instagram-reels-downloader/": "Paste a public Reel link to save the clip as MP4.",
  "/instagram-stories-downloader/": "Paste the link to an active public video Story.",
  "/instagram-viewer/": "Watch a public Instagram video or Reel in your browser.",
  "/facebook-video-downloader/": "Paste a public Facebook video or Reel link to save an MP4.",
  "/dailymotion-video-downloader/": "Paste a Dailymotion or dai.ly link to choose a video quality.",
  "/vimeo-video-downloader/": "Use a public Vimeo video or player link to find available MP4 files.",
  "/vk-video-downloader/": "Paste a public VK or VK Video link to save one clip.",
  "/reddit-video-downloader/": "Paste a Reddit post or direct video link to save a public clip.",
  "/pinterest-video-downloader/": "Paste a public video Pin link to save the clip as MP4.",
  "/threads-downloader/": "Paste a public Threads post link to find its video.",
  "/mp4-converter/": "Convert MOV, MKV, WebM or MP4 files to MP4 with H.264 video.",
  "/mp4-to-mp3/": "Extract the first audio track from an MP4 recording.",
  "/mov-to-mp4/": "Convert a QuickTime recording to MP4 for playback on other devices.",
  "/mp4-to-gif/": "Select a clip from 1 to 30 seconds to create a silent GIF.",
  "/mkv-to-mp4/": "Save the first video and audio tracks from an MKV file as MP4.",
  "/webm-to-mp4/": "Convert a WebM recording to MP4 for sharing and playback.",
  "/tools/": "Find a downloader, file converter or caption tool.",
};

function toolIntro(path) {
  return toolIntros[path] ? `<p class="lead">${escape(toolIntros[path])}</p>` : "";
}

function breadcrumbs(route) {
  return `<nav class="breadcrumbs content" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">&gt;</span><span>${escape(route.label)}</span></nav>`;
}
function legalContent(route) {
  const privacy = route.path === paths.privacy;
  return `<article class="document-page content"><h1 id="page-title">${privacy ? "Privacy Policy" : "Terms of Service"}</h1>${privacy ? `<p class="document-lead">Please read this information before submitting a media link. This policy describes this independent local build only.</p><p>This application has no advertising, analytics or third-party tracking scripts. It does not collect credentials from the reference website or require an account.</p><h2>Information processed</h2><p>The server receives the media URL you submit and contacts the configured source host to check and stream the file. The source host can observe requests from this server. URLs can contain private information; submit only links you are permitted to share.</p><h2>Temporary storage and cookies</h2><p>Download jobs, including the submitted URL, are kept in server memory for up to five minutes. Downloaded media is streamed rather than stored on disk. Restarting the server clears active jobs and sessions.</p><p>An anonymous session cookie associates download jobs with your browser and expires after one hour. This cookie is used for the download workflow.</p><h2>Your choices</h2><p>You can stop using the service and remove its cookie in your browser. See the <a href="${paths.terms}">Terms of Service</a> for permitted use.</p>` : `<p class="document-lead">This independent reconstruction is provided for local evaluation. It is not operated by or affiliated with SaveFrom.net.</p><p>These terms apply to this local application and describe the features actually provided. By using the downloader, you are responsible for ensuring that you have permission to retrieve and save the media.</p><h2>Permitted use</h2><p>Download only content that you own or have permission to save. Do not use this application to access private accounts, circumvent access controls, or retrieve protected content.</p><h2>Available functionality</h2><p>The downloader retrieves original media files from explicitly configured HTTPS sources. Platform extraction, format conversion and quality enhancement are not enabled. Navigational pages for those services document the reference structure and do not promise those features.</p><h2>Availability and responsibility</h2><p>Links can expire, files can become unavailable, and source hosts can reject requests. The application does not guarantee access, a particular quality, or uninterrupted operation. Keep your own copy of files you are entitled to retain.</p><h2>Privacy</h2><p>Read the <a href="${paths.privacy}">Privacy Policy</a> for details of temporary URL processing, cookies and media streaming.</p><h2>No installation or payment</h2><p>This build requires no extension, account, subscription or payment. No official installer is distributed here.</p>`}</article>`;
}
function contactContent() {
  return `<article class="utility-page content"><h1 id="page-title">Feedback</h1><p>Please read the <a href="${paths.faq}">FAQ</a> first; it may already answer your question.</p><p><strong>This is an independent local build.</strong> No support mailbox or remote feedback service is configured.</p><h2>If you report an error to the operator</h2><p>Include these details in your own project issue or development notes:</p><ul><li>The page address and the media source hostname.</li><li>The exact error message shown by this application.</li><li>Your browser name and version.</li><li>The steps that reproduce the issue.</li></ul><p>Remove private tokens and personal information from links before sharing them.</p><p><a href="/">Return to the downloader</a></p></article>`;
}
function faqContent() {
  const questions = [
    [
      "What does this local downloader do?",
      "It checks an enabled HTTPS source and streams the original media file to your browser.",
    ],
    [
      "How do I use the service?",
      "Paste a direct media URL on the home page, select Download, then choose the available format.",
    ],
    ...faq,
    [
      "Is an extension required?",
      "No. This local build runs in your browser and does not distribute an extension.",
    ],
    [
      "Where are downloaded files stored?",
      "Your browser saves the file to its configured download location. The server does not retain a copy.",
    ],
    [
      "Why is a platform link unavailable?",
      "Social platform extraction has not been connected. A service page preserves the reference navigation without enabling that platform.",
    ],
    [
      "Can I resume a download?",
      "Resume behavior depends on the browser and source server. This build does not promise resumable transfers.",
    ],
    [
      "How do I report an error?",
      "Open Feedback for the information to include when reporting an issue to your project operator.",
    ],
  ];
  return `<article class="utility-page faq-page content"><h1 id="page-title">FAQ - Frequently Asked Questions</h1>${questions.map(([q, a]) => `<details><summary>${escape(q)}</summary><p>${escape(a)}</p></details>`).join("")}</article>`;
}
function converterContent(route, available) {
  const secondary = groups.find(([name]) => name === "File converters")[1];
  return `${breadcrumbs(route)}<article class="converter-page content"><h1 id="page-title">${escape(route.heading || route.label)}</h1>${toolIntro(route.path)}<section class="conversion-panel" aria-label="Conversion availability"><span class="unavailable-button" aria-disabled="true">File conversion unavailable</span><p>File uploads and conversion are not connected in this build.</p><small>No file is selected, uploaded or stored.</small></section><h2>Other file converters</h2><div class="service-grid converter-links">${secondary
    .filter(([, , url]) => url !== route.path && available(url))
    .map((item) => tile(item, available))
    .join(
      "",
    )}</div><p class="notice">Conversion is not implemented. <a href="/">Use the direct media downloader</a> for enabled HTTPS sources.</p></article>`;
}
function installContent() {
  return `<article class="install-page"><div class="install-feature content"><div class="browser-illustration" aria-hidden="true"><div class="browser-dots">● ● ●</div><div class="illustration-arrow">↓</div><span>Save original media</span></div><div><h1 id="page-title">Use the downloader directly in your browser</h1><p class="install-subtitle">No installation required.</p><a class="download-link" href="/">Open downloader</a><p class="install-disclosure">The reference offers a separate helper extension. This independent build does not distribute, install or verify that product.</p></div></div><section class="content install-details"><h2>A browser-based download workflow</h2><p>Paste a direct HTTPS media link from an enabled source, review the available original format, and save the file.</p><p>No extension, account or payment is required by this local build.</p><a href="${paths.how}">Read the download instructions</a></section></article>`;
}
function serviceContent(route) {
  const facebook = route.path === paths.facebook;
  return `<section class="service-introduction${facebook ? " split-introduction" : ""}"><div><h2>${facebook ? "Save available media in its original format" : "Download workflow and source availability"}</h2><p>${escape(route.label)} extraction is not connected in this independent build. The form above accepts a direct HTTPS media file from an enabled source.</p><p>Review the actual format returned by the server before saving a file. No resolution, conversion or platform support is simulated.</p><p><a href="${paths.how}">How to use the downloader</a> · <a href="${paths.faq}">Frequently asked questions</a></p></div>${facebook ? '<div class="source-preview"><span aria-hidden="true">▶</span><p>Direct media preview</p><small>Availability depends on the configured source.</small></div>' : ""}</section>${instructions()}${faqs()}`;
}
function pageContent(route, home) {
  if (home)
    return `<section><h2>Download Videos Easily with SaveVideos</h2><p>Paste a media link above to get started. This independent service retrieves original media files from enabled sources, without installing a browser extension.</p><h2>Download High-Quality MP4 Videos</h2><p>Keep the original format and quality of an available source. MP4, WebM, MP3 and Ogg containers can be recognized. Availability depends on the actual file; conversion and higher resolutions are not generated.</p></section>${instructions()}<section><h2>Download Videos in Their Original Resolution</h2><p>The original media is streamed directly to your device. A file size is shown only when supplied by the upstream server. No quality, duration or progress percentage is invented.</p><h2>Download Videos on Any Browser</h2><p>Use this downloader in a modern browser on desktop, tablet or mobile. Enter a link, review the result, and download the file.</p></section>${faqs()}`;
  if (route.path === paths.terms)
    return `<section class="article"><h2>Terms of Service</h2><p>This is an independent local reconstruction for evaluation. Download only media you own or are permitted to save. You remain responsible for permission to use the media.</p><p>Supported sources are explicitly configured by the operator. This service does not provide access to private accounts or protected content. Availability, quality and format depend on the source.</p><p>No account, subscription, third-party extension or payment is required by this local build.</p></section>`;
  if (route.path === paths.privacy)
    return `<section class="article"><h2>Privacy Policy</h2><p>Your submitted media URL is held in server memory for up to five minutes, then removed. The host of the media file receives requests from this server. Download jobs are tied to an anonymous session cookie.</p><p>This build includes no advertising, analytics or third-party tracking scripts. It does not store cookies or credentials from the reference website. Downloaded files are streamed and are not stored on the server.</p><p>Restarting the server clears active jobs and sessions. The session cookie expires after one hour.</p></section>`;
  if (route.path === paths.how || route.path === paths.faq)
    return instructions() + faqs();
  if (route.path === paths.install || route.path === "/android-downloader/")
    return `<section class="article"><h2>Use the downloader in your browser</h2><p>This local build does not require an installation. A browser extension and Android application are separate products and are not included.</p><a href="/">Return to the downloader</a></section>`;
  return `<section class="article"><h2>${escape(route.label)}</h2><p>This page follows a service route discovered on the reference website. ${/convert|mp3|gif|mov|mkv|webm/i.test(route.path) ? "Media conversion is not enabled in this build." : "An extraction integration for this platform is not enabled in this build."}</p><p>You can use a direct media URL from an enabled source in the downloader above. Unsupported links produce a clear error instead of a simulated result.</p><a href="/#how-to">See the supported download workflow</a></section>${instructions()}${faqs()}`;
}
export function renderPage(
  pathname,
  {
    publicOrigin = "http://127.0.0.1:3000",
    indexable = false,
    allowedHosts = [],
    youtubeEnabled = extractorInstalled,
    instagramEnabled = installedInstagram,
    tiktokEnabled = installedTikTok,
    processingEnabled = mergeEnabled,
  } = {},
) {
  const home = pathname === "/";
  const route = home
    ? { path: pathname, label: "Free Online Video Downloader" }
    : routes.get(pathname);
  if (!route) return renderNotFound(publicOrigin);
  const kind = pageKind(route, home);
  const heading = home
    ? "Free Online Video Downloader"
    : route.heading || route.label;
  const title = `${heading} | SaveVideos`;
  const description = home
    ? "Download original media files from enabled HTTPS sources with this independent local video downloader."
    : "Use the independent local downloader and review source availability, instructions and limitations.";
  const canonical = `${publicOrigin}${home ? "/" : pathname}`;
  const routeAvailable = (path) => {
    const operation = pageOperation(path);
    if (operation === "unavailable") return false;
    if (operation === "convert" && !processingEnabled) return false;
    const source = pageSource(path);
    if (source === "youtube") return youtubeEnabled;
    if (source === "instagram") return instagramEnabled;
    if (source === "tiktok") return tiktokEnabled;
    if (source === "threads") return true;
    if (source) return extractorInstalled;
    return true;
  };
  const nav = [
    ["YouTube", paths.youtube],
    ["YouTube MP3", "/youtube-music-downloader/"],
    ["Instagram", paths.instagram],
    ["TikTok", paths.tiktok],
    ["TikTok MP3", "/tiktok-to-mp3/"],
    ["Captions", "/youtube-subtitles/"],
    ["How to", paths.how],
    ["Tools", "/tools/"],
  ];
  let html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(title)}</title><meta name="description" content="${escape(description)}"><meta name="robots" content="${indexable ? "index,follow" : "noindex,nofollow"}"><link rel="canonical" href="${escape(canonical)}"><meta property="og:type" content="website"><meta property="og:title" content="${escape(title)}"><meta property="og:description" content="${escape(description)}"><meta property="og:url" content="${escape(canonical)}"><meta property="og:site_name" content="SaveVideos"><link rel="icon" href="/assets/savevideos-mark.svg" type="image/svg+xml"><link rel="stylesheet" href="/style.css?v=20261216-cards1"><script src="/app.js?v=20261215-savevideos1" defer></script><script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": home || kind === "service" ? "WebApplication" : "WebPage", name: "SaveVideos", url: canonical, applicationCategory: "MultimediaApplication", operatingSystem: "Web", description }).replace(/</g, "\\u003c")}</script></head><body><a class="skip-link" href="#main">Skip to content</a><header class="header">
    <div class="page-width-inner">
      <a href="/" class="logo" aria-label="SaveVideos home" title="SaveVideos"><img src="/assets/savevideos-mark.svg" alt="" width="44" height="44"></a>
      <button id="menu-toggle" class="menu-toggle" type="button" aria-label="Toggle menu" aria-controls="nav-top" aria-expanded="false"><span></span></button>
      <nav id="nav-top" aria-label="Main navigation">${nav.map(([t,h]) => `<a href="${h}"${pathname === h ? ' aria-current="page"' : ""}>${t}</a>`).join("")}</nav>
    </div></header><main id="main"><section class="hero" aria-labelledby="page-title">
    <h1 id="page-title">${escape(heading)}</h1>
    ${toolIntro(pathname)}
    <div class="form-container"><form id="download-form" novalidate>
      <div class="form-block"><label class="sr-only" for="video-url">Media URL</label>
        <div class="input-wrap">
          <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M10 13a5 5 0 0 0 7 .2l4-4a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7-.2l-4 4a5 5 0 0 0 7 7l2-2"/></svg>
          <input id="video-url" name="url" type="url" inputmode="url" autocomplete="off" spellcheck="false" placeholder="Paste your video link here" aria-describedby="status">
          <button id="paste-button" type="button" hidden>Paste</button><button id="clear-button" type="button" aria-label="Clear link" hidden>×</button>
        </div><button id="submit-button" type="submit">Download</button></div>
      <p class="terms">By using SaveVideos, you agree to our <a href="${paths.terms}">Terms</a> and <a href="${paths.privacy}">Privacy Policy</a>.</p>
    </form>
    <p id="status" role="status" aria-live="polite" aria-atomic="true"></p>
    <section id="result" aria-label="Media result" hidden></section>
    <div class="tutorial"><button id="tutorial-button" type="button">How to download</button></div>
    </div></section><section class="services-section content" aria-label="Video and caption tools">${directory(routeAvailable)}<div id="enabled-sources" hidden></div></section>
    <div class="content editorial">${pageContent(route, home)}</div></main>${siteFooter()}</body></html>`;
  html = html.replace(
    "<body>",
    `<body class="page-${kind}${route.path === paths.facebook ? " service-facebook" : ""}${route.path === paths.youtube ? " service-youtube" : ""}">`,
  );
  if (!home) {
    const start = html.indexOf('<main id="main">');
    const end = html.indexOf("</main>", start);
    const heroStart = html.indexOf('<section class="hero"', start);
    const heroEnd = html.indexOf('<section class="services-section', heroStart);
    const hero = html.slice(heroStart, heroEnd);
    let content = "";
    if (kind === "legal") content = legalContent(route);
    else if (kind === "contact") content = contactContent();
    else if (kind === "faq") content = faqContent();
    else if (kind === "converter")
      content = converterContent(route, routeAvailable);
    else if (kind === "install") content = installContent();
    else if (kind === "how")
      content =
        breadcrumbs(route) +
        hero +
        `<div class="content how-directory"><ul><li><a href="/#how-to">How to download a direct media file</a></li><li><a href="${paths.faq}">Why a download link is not working</a></li><li><a href="${paths.install}">Use the downloader without installation</a></li></ul></div>`;
    else {
      const related = relatedTools(pathname, routeAvailable);
      content =
        breadcrumbs(route) +
        hero + related +
        `<p id="enabled-sources" class="availability service-availability">Available here: direct media from ${allowedHosts.map(escape).join(", ")}.<br>${escape(route.label)} extraction is not connected.</p><div class="content editorial service-editorial">${serviceContent(route)}</div>`;
    }
    html =
      html.slice(0, start) +
      `<main id="main">${content}</main>` +
      html.slice(end + 7);
  }
  if (youtubeEnabled) {
    html = html.replaceAll(
      "Original media · Secure HTTPS downloads",
      "Public YouTube MP4 · Direct media · Secure HTTPS",
    );
    html = html.replaceAll(
      "Social platform extraction and format conversion are not connected.",
      "Other social platforms and format conversion are not connected.",
    );
    html = html.replaceAll(
      "Direct media files hosted on the enabled domains listed above are available. The platform pages are preserved from the reference navigation; social platform extraction is not connected in this build.",
      "Public YouTube videos with an available combined MP4 stream, plus direct media files from configured HTTPS sources, are supported. Other social platforms and conversion are not connected.",
    );
    html = html.replaceAll(
      "YouTube extraction is not connected in this independent build. The form above accepts a direct HTTPS media file from an enabled source.",
      "Public YouTube videos with an available combined MP4 stream are supported. The form also accepts direct HTTPS media files from enabled sources. Other social platforms and conversion are not connected.",
    );
    html = html.replaceAll(
      "YouTube extraction is not connected.",
      "Public YouTube videos with an available combined MP4 stream are supported. Other social platforms and conversion are not connected.",
    );
    html = html.replaceAll(
      "social platform extraction has not been connected",
      "other social platform extraction has not been connected",
    );
    html = html.replaceAll(
      "Social platform extraction has not been connected. A service page preserves the reference navigation without enabling that platform.",
      "Public YouTube videos need an available combined MP4 stream. Other social platforms are not connected; a service page alone does not enable extraction.",
    );
    html = html.replaceAll(
      "This independent local build retrieves original media files from enabled sources, without installing a browser extension.",
      "This independent local build supports public YouTube videos with an available combined MP4 stream, plus original media files from enabled HTTPS sources, without installing a browser extension.",
    );
    html = html.replaceAll(
      "Platform extraction, format conversion and quality enhancement are not enabled.",
      "Public YouTube videos with an available combined MP4 stream are supported. Other platform extraction, format conversion and quality enhancement are not enabled.",
    );
  }
  if (!html.includes('id="enabled-sources"'))
    html = html.replace(
      'aria-describedby="status enabled-sources"',
      'aria-describedby="status"',
    );
  if (instagramEnabled || tiktokEnabled) {
    const platforms = [
      ...(youtubeEnabled ? ["YouTube combined MP4"] : []),
      ...(instagramEnabled ? ["Instagram public MP4"] : []),
      ...(tiktokEnabled ? ["TikTok public MP4"] : []),
    ];
    const support = `Available sources: ${platforms.join(", ")}, and direct HTTPS media from configured hosts. Availability depends on each public video. Other sources, format conversion and stream merging are not supported.`;
    html = html.replace(
      /<p class="support-note">[^<]*<\/p>/,
      `<p class="support-note">${escape(platforms.map((x) => x.replace(" public MP4", "").replace(" combined MP4", "")).join(" · "))} · Direct media · Secure HTTPS</p>`,
    );
    html = html.replace(
      /(<p id="enabled-sources"[^>]*>)[\s\S]*?<\/p>/,
      `$1${escape(support)}</p>`,
    );
    for (const old of [
      "Public YouTube videos with an available combined MP4 stream, plus direct media files from configured HTTPS sources, are supported. Other social platforms and conversion are not connected.",
      "Direct media files hosted on the enabled domains listed above are available. The platform pages are preserved from the reference navigation; social platform extraction is not connected in this build.",
      "Public YouTube videos need an available combined MP4 stream. Other social platforms are not connected; a service page alone does not enable extraction.",
    ])
      html = html.replaceAll(old, support);
    for (const [name, enabled] of [
      ["Instagram", instagramEnabled],
      ["TikTok", tiktokEnabled],
    ])
      if (enabled) {
        html = html.replaceAll(
          `${name} extraction is not connected in this independent build. The form above accepts a direct HTTPS media file from an enabled source.`,
          `Public ${name} video extraction is enabled for accessible MP4 files. Private content and multi-item collections are not supported.`,
        );
      }
    html = html.replaceAll(
      "Other social platforms and conversion are not connected.",
      "Unsupported sources and format conversion are not connected.",
    );
    html = html.replaceAll(
      "Other social platforms and format conversion are not connected.",
      "Unsupported sources and format conversion are not connected.",
    );
  }
  html = html.replaceAll(
    "Downloaded files are streamed and are not stored on the server.",
    "Direct media is streamed. TikTok files are kept in a private temporary cache while a five-minute download job is active; interrupted files are cleaned within ten minutes when the server is running.",
  );
  const operation = pageOperation(pathname);
  const source = pageSource(pathname);
  const sourceAvailable = !source
    ? true
    : source === "youtube"
      ? youtubeEnabled
      : source === "instagram"
        ? instagramEnabled
        : source === "tiktok"
          ? tiktokEnabled
          : source === "threads"
            ? true
            : extractorInstalled;
  const serviceUnavailable =
    operation === "unavailable" ||
    (operation === "convert" && !processingEnabled) ||
    !sourceAvailable;
  html = html.replace(
    'id="download-form"',
    `id="download-form" data-operation="${operation}"`,
  );
  const available = [
    "direct HTTPS media from configured hosts",
    youtubeEnabled && "public YouTube videos and published captions",
    instagramEnabled && "public Instagram videos",
    tiktokEnabled && "public TikTok videos",
    processingEnabled && "file conversions and stream merging",
  ]
    .filter(Boolean)
    .join(", ");
  const supportText = `Supported here: ${available}. Video and file conversion services appear only when their required components are installed.`;
  const hint =
    {
      facebook:
        "Some Facebook links are unavailable from this server. You can also use a direct public MP4 link from fbcdn.net.",
      vimeo:
        "Use a public Vimeo link or an owner-provided MP4 link from vimeocdn.com. Protected streams cannot be downloaded.",
      reddit:
        "Use a public post or a direct v.redd.it MP4 link. Some posts require sign-in and some video tracks have no audio.",
      threads:
        "Only public posts with a direct video in their link preview are supported.",
    }[source] ||
    (pathname.includes("instagram-stories")
      ? "Use one active public video Story link with its numeric ID. Stories requiring sign-in are unavailable."
      : "");
  html = html.replace(
    /(<p id="enabled-sources"[^>]*>)[\s\S]*?<\/p>/g,
    `$1${escape(hint || supportText)}</p>`,
  );
  html = html.replaceAll(
    "Downloaded media is streamed rather than stored on disk. Restarting the server clears active jobs and sessions.",
    "Direct media, Instagram and combined YouTube files are streamed. Higher-quality YouTube downloads temporarily store video and audio while merging, then delete them after transfer. TikTok files use a private temporary cache for five-minute jobs. Abandoned files are cleaned within ten minutes while the server runs. Restarting clears in-memory jobs.",
  );
  html = html.replaceAll(
    "Your browser saves the file to its configured download location. The server does not retain a copy.",
    "Your browser saves the file to its download location. TikTok and high-quality YouTube merging use private temporary server files. Direct media and combined videos are streamed.",
  );
  html = html.replaceAll(
    "Other platform extraction, format conversion and quality enhancement are not enabled.",
    "Instagram and TikTok public videos are also supported when enabled. Format conversion and quality enhancement are unavailable.",
  );
  if (operation === "subtitles" || operation === "transcript") {
    html = html.replace(
      'type="submit">Download</button>',
      'type="submit">Find captions</button>',
    );
    html = html.replace(
      "Download workflow and source availability",
      "Choose a caption language and file format",
    );
    html = html.replace(
      /<p>YouTube (?:Subtitles|Transcript) extraction[^<]*<\/p>/,
      "<p>Paste a public YouTube video link to find its published caption tracks. Select a language, then download SRT, VTT or plain text. Automatically generated captions are labelled. This does not generate speech-to-text for videos without captions.</p>",
    );
    html = html.replace('id="sample-link"', 'id="caption-sample-link"');
    html = html.replace(
      "Try a short public-domain sample",
      "Open the video downloader sample",
    );
    html = html.replaceAll(
      "Ready. Choose a format and download your file.",
      "Ready. Choose a language and caption format.",
    );
  }
  if (operation === "video" && !home && !serviceUnavailable)
    html = html.replace(
      /<p>[^<]*extraction is not connected in this independent build\. The form above accepts a direct HTTPS media file from an enabled source\.<\/p>/g,
      `<p>${escape(supportText)}</p>`,
    );
  if (serviceUnavailable) {
    const service = pageSource(pathname) || route.label;
    const unavailableMain = `<main id="main"><nav class="breadcrumbs content" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">›</span><span>${escape(route.label)}</span></nav><section class="content unavailable-page"><h1 id="page-title">${escape(heading)} is not available here</h1><p role="status">${escape(service)} downloading is currently unavailable. This page cannot fetch or convert that source yet.</p><p>Direct HTTPS media files from configured hosts are available on the home page.</p><a class="download-link" href="/">Open direct media downloader</a></section></main>`;
    html = html.replace(/<main id="main">[\s\S]*?<\/main>/, unavailableMain);
  }
  if (operation === "information" && kind === "service") {
    const details = {
      "/api-guide/": [
        "Local API",
        "POST /api/resolve accepts a JSON URL and operation (video, subtitles or transcript). Download the chosen format through the returned session-bound job. Links expire after five minutes. This API is for same-origin local use; no public API keys are issued.",
      ],
      "/webmasters/": [
        "For webmasters",
        "This local build has no partnership or embed programme. Use the local downloader directly. No advertising or revenue sharing is configured.",
      ],
      "/advertising/": [
        "Advertising",
        "This local build has no advertising service or campaign submission system.",
      ],
    };
    const [label, text] = details[pathname] || [
      heading,
      "Read the guide to use the available downloader.",
    ];
    const start = html.indexOf('<main id="main">'),
      end = html.indexOf("</main>", start);
    html =
      html.slice(0, start) +
      `<main id="main"><article class="document-page content"><h1 id="page-title">${escape(label)}</h1><p>${escape(text)}</p><a href="/">Open downloader</a></article></main>` +
      html.slice(end + 7);
  }
  if (kind === "how")
    html = html.replace(
      /<section class="hero"[\s\S]*?<\/section>(?=<div class="content how-directory")/,
      '<section class="content document-page"><h1 id="page-title">How to download</h1><p>Choose a supported service, paste a public video URL, then select an available format. For captions, use the dedicated YouTube Subtitles or Transcript page.</p></section>',
    );
  if (pathname === "/eula/")
    html = html.replaceAll("Terms of Service", "Local build use agreement");
  if (mergeEnabled) {
    html = html.replaceAll(
      "with an available combined MP4 stream",
      "with an available MP4 stream; higher qualities are combined with a separate audio track",
    );
    html = html.replaceAll(
      "Other sources, format conversion and stream merging are not supported.",
      "Other sources and general format conversion are not supported.",
    );
  }
  html = html.replaceAll(
    "The source host can observe requests from this server.",
    "The source host can observe requests from this server. YouTube thumbnails are loaded from i.ytimg.com by your browser without a referrer.",
  );
  html = html.replace(
    "/app.js?v=20261215-savevideos1",
    `/app.js?v=${appVersion}`,
  );
  html = html.replace("style.css?v=20261216-cards1", "style.css?v=responsive-13");
  if (pathname === "/tools/") {
    html = html.replace(/<main id="main">[\s\S]*?<\/main>/, () =>
      `<main id="main"><div class="content document-page"><h1 id="page-title">All tools</h1>${toolIntro(pathname)}
       <label class="tool-search">Find a tool<input type="search" id="tool-search" placeholder="Search TikTok, MP3, subtitles…" autocomplete="off"></label>
       <p id="tool-count" role="status"></p>${directory(routeAvailable)}${deviceGuides()}
       <div class="content editorial"></div></div></main>`);
  }
  if (processingEnabled && pathname === "/youtube-music-downloader/") {
    html = html
      .replace(
        "</head>",
        '<script src="/converter.js?v=4" defer></script></head>',
      )
      .replace(
        /<p id="enabled-sources"/,
        `<details id="mp3-upload" class="conversion-panel"><summary>Convert an MP4 from your device</summary><form id="conversion-form" data-tool="mp4-to-mp3"><label for="conversion-file">Upload an MP4 you have permission to convert (up to 100 MiB)</label><input id="conversion-file" type="file" accept=".mp4,video/mp4" required><p id="convert-selection" class="convert-selection" aria-live="polite"></p><div class="convert-actions"><button id="convert-submit" type="submit" disabled>Convert file to MP3</button><button id="convert-clear" type="button" hidden>Clear selection</button><button id="convert-cancel" type="button" hidden>Cancel conversion</button></div><p id="convert-status" role="status"></p><div id="convert-result"></div></form></details><p id="enabled-sources"`,
      );
  }
  if (source && kind === "service") {
    html = html.replace(/<p class="(?:support-note|build-note)">[^<]*<\/p>/g, "");
    if (!hint) html = html.replace(/<p id="enabled-sources"[^>]*>[\s\S]*?<\/p>/, "")
      .replace('aria-describedby="status enabled-sources"', 'aria-describedby="status"');
  }
  return applySeo(html, pathname, {
    publicOrigin,
    indexable,
    youtubeEnabled,
    instagramEnabled,
    tiktokEnabled,
    processingEnabled,
  });
}
export function renderNotFound() {
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Page not found | SaveVideos</title><link rel="stylesheet" href="/style.css?v=responsive-13"><body><main class="content article missing"><a href="/" aria-label="SaveVideos home"><img src="/assets/savevideos-mark.svg" alt="" width="52" height="52"></a><h1>Page not found</h1><p>Check the address or choose a tool to continue.</p><a class="download-link" href="/">Return to the downloader</a><a href="/tools/">Browse all tools</a></main>${siteFooter()}</body></html>`;
}
