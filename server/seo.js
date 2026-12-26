import { getSeoPage, seoPages, REVIEWED, links, guideImages } from "./seo-pages.js";
import { conversionForPage, conversionProfiles } from "./conversion.js";
import { pageOperation, pageSource } from "./capabilities.js";
export const escapeSeo = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
export function publicIndexingEnabled(origin, requested) {
  try {
    const u = new URL(origin);
    return (
      !!requested &&
      u.protocol === "https:" &&
      u.hostname.includes(".") &&
      !/^(?:\d[\d.]*|\[.*\])$/.test(u.hostname) &&
      !/(?:^|\.)(?:localhost|local|test|invalid)$/.test(u.hostname)
    );
  } catch {
    return false;
  }
}
function availableForIndex(path, availability = {}) {
  const operation = pageOperation(path);
  if (operation === "unavailable") return false;
  if (
    path === "/" &&
    (availability.youtubeEnabled === false ||
      availability.instagramEnabled === false ||
      availability.tiktokEnabled === false ||
      availability.processingEnabled === false)
  )
    return false;
  if (operation === "convert" && availability.processingEnabled === false)
    return false;
  if (
    [links.youtube, links.mp3, links.mp4, links.shorts, "/tiktok-to-mp3/",
     "/youtube-downloader-iphone/", "/youtube-downloader-android/"].includes(path) &&
    availability.processingEnabled === false
  )
    return false;
  const source = pageSource(path);
  if (source === "youtube" && availability.youtubeEnabled === false)
    return false;
  if (source === "instagram" && availability.instagramEnabled === false)
    return false;
  if (source === "tiktok" && availability.tiktokEnabled === false)
    return false;
  return true;
}
export function sitemapPaths(availability = {}) {
  return [...seoPages.values()]
    .filter(
      (p) =>
        p.eligible &&
        p.path === p.canonical &&
        availableForIndex(p.path, availability),
    )
    .map((p) => p.path);
}
const slug = (value) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
function guideFigure(page, section) {
  const image = guideImages[page.path];
  if (!image) return "";
  const [target, name, width, height, alt, caption] = image;
  if (target !== section.id && target !== section.heading) return "";
  return `<figure class="guide-example"><img loading="lazy" decoding="async" src="/assets/guide-${name}.png" width="${width}" height="${height}" alt="${escapeSeo(alt)}"><figcaption>${escapeSeo(caption)}</figcaption></figure>`;
}

function content(page) {
  const e = escapeSeo;
  const sections = page.sections.map((section, i) => ({
    ...section,
    id: section.id || `guide-${i + 1}-${slug(section.heading)}`,
  }));
  const toc =
    sections.length > 2
      ? `<nav class="article-toc" aria-label="On this page"><strong>On this page</strong><ul>${sections.map((s) => `<li><a href="#${e(s.id)}">${e(s.heading)}</a></li>`).join("")}${page.faq.length ? '<li><a href="#page-questions">Questions and answers</a></li>' : ""}</ul></nav>`
      : "";
  return `<article class="seo-article"><p class="content-intro">${e(page.intro)}</p>${page.path === links.install ? '<p><a class="download-link" href="/assets/savevideos-helper-1.0.0.zip" download>Download Helper (ZIP)</a></p>' : ""}${toc}${sections
    .map(
      (section) =>
        `<section id="${e(section.id)}"><h2>${e(section.heading)}</h2>${(section.paragraphs || []).map((p) => `<p>${e(p)}</p>`).join("")}${section.steps ? `<ol class="download-steps">${section.steps.map((step) => `<li>${e(step)}</li>`).join("")}</ol>` : ""}${
          section.table
            ? `<div class="table-scroll" role="region" aria-label="${e(section.heading)}" tabindex="0"><table><thead><tr>${section.table[0].map((cell) => `<th scope="col">${e(cell)}</th>`).join("")}</tr></thead><tbody>${section.table
                .slice(1)
                .map(
                  (row) =>
                    `<tr>${row.map((cell) => `<td>${e(cell)}</td>`).join("")}</tr>`,
                )
                .join("")}</tbody></table></div>`
            : ""
        }${guideFigure(page, section)}</section>`,
    )
    .join(
      "",
    )}${page.path === links.home ? '<p class="sample"><a href="/#download-form" id="sample-link">Try a short public-domain video sample</a></p>' : ""}${page.faq.length ? `<section id="page-questions" class="page-questions"><h2>Questions and answers</h2>${page.faq.map((f) => `<details><summary>${e(f.question)}</summary><p>${e(f.answer)}</p></details>`).join("")}</section>` : ""}<aside class="related-guides" aria-label="Related tools and guides"><h2>Related tools and guides</h2><ul>${page.related
    .map((path) => getSeoPage(path))
    .filter(Boolean)
    .map((p) => `<li><a href="${e(p.path)}">${e(p.heading)}</a></li>`)
    .join(
      "",
    )}</ul></aside><p class="review-note">Guide reviewed <time datetime="${REVIEWED}">${REVIEWED}</time>. <a href="${links.how}#guide-5-where-to-find-the-saved-file">Find your saved file</a> · <a href="${links.privacy}">Privacy and temporary files</a></p></article>`;
}
export function structuredData(page, origin, available = true) {
  const canonical = origin + page.canonical;
  const tool = [
    links.home,
    links.youtube,
    links.mp3,
    links.mp4,
    links.shorts,
    links.instagram,
    links.reels,
    links.tiktok,
    links.ttmp4,
    links.subtitles,
    links.transcript,
  ].includes(page.path);
  const graph = [
    {
      "@type": "Organization",
      "@id": origin + "/#organization",
      name: "SaveVideos",
      url: origin + "/",
    },
    {
      "@type": "WebSite",
      "@id": origin + "/#website",
      url: origin + "/",
      name: "SaveVideos",
      inLanguage: "en",
      publisher: { "@id": origin + "/#organization" },
    },
    {
      "@type": "WebPage",
      "@id": canonical + "#page",
      url: canonical,
      name: page.heading,
      description: page.description,
      inLanguage: "en",
      isPartOf: { "@id": origin + "/#website" },
      dateModified: REVIEWED,
    },
  ];
  if (page.path !== links.home)
    graph.push({
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: origin + "/" },
        {
          "@type": "ListItem",
          position: 2,
          name: page.heading,
          item: canonical,
        },
      ],
    });
  if (tool && available)
    graph.push({
      "@type": "WebApplication",
      "@id": canonical + "#application",
      url: canonical,
      name: page.heading,
      description: page.description,
      applicationCategory: "MultimediaApplication",
      operatingSystem: "Web browser",
      inLanguage: "en",
      isAccessibleForFree: true,
    });
  // No fabricated reviews, rankings or FAQ rich-result eligibility claims.
  return { "@context": "https://schema.org", "@graph": graph };
}
export function applySeo(html, path, { publicOrigin, indexable, ...availability }) {
  let page = getSeoPage(path);
  if (!page) return html;
  const directOnly =
    path === "/" &&
    !availability.youtubeEnabled &&
    !availability.instagramEnabled &&
    !availability.tiktokEnabled &&
    !availability.processingEnabled;
  const unavailablePage =
    !directOnly && !availableForIndex(path, availability);
  if (directOnly)
    page = {
      ...page,
      heading: "SaveVideos Video Downloader",
      title: "SaveVideos: Direct Media Downloader",
      description:
        "Download direct HTTPS media files from configured hosts. Social platform extraction and format conversion are not available in this deployment.",
    };
  else if (unavailablePage)
    page = {
      ...page,
      heading: page.heading,
      title: `${page.heading} unavailable | SaveVideos`,
      description: `${page.heading} is currently unavailable. Direct HTTPS media downloads remain available from configured hosts.`,
    };
  const e = escapeSeo,
    canonical = publicOrigin + page.canonical,
    title = page.title.includes("SaveVideos")
      ? page.title
      : page.title.length <= 43
        ? page.title + " | SaveVideos"
        : page.title;
  const canIndex =
    publicIndexingEnabled(publicOrigin, indexable) &&
    page.eligible &&
    availableForIndex(path, availability);
  html = html
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${e(title)}</title>`)
    .replace(
      /<meta name="description" content="[^"]*">/,
      `<meta name="description" content="${e(page.description)}">`,
    )
    .replace(
      /<meta name="robots" content="[^"]*">/,
      `<meta name="robots" content="${canIndex ? "index,follow,max-image-preview:large" : "noindex,follow"}">`,
    )
    .replace(
      /<link rel="canonical" href="[^"]*">/,
      `<link rel="canonical" href="${e(canonical)}">`,
    )
    .replace(
      /<h1 id="page-title">[\s\S]*?<\/h1>/,
      `<h1 id="page-title">${e(page.heading)}</h1>`,
    )
    .replace(/<meta property="og:(?:title|description|url|type|site_name)"[^>]*>/g, "")
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, "");
  const social = `<meta property="og:type" content="website"><meta property="og:title" content="${e(title)}"><meta property="og:description" content="${e(page.description)}"><meta property="og:url" content="${e(canonical)}"><meta property="og:site_name" content="SaveVideos"><meta property="og:locale" content="en_US"><meta property="og:image" content="${e(publicOrigin)}/assets/social-card.svg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="SaveVideos: video, audio and caption tools"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${e(title)}"><meta name="twitter:description" content="${e(page.description)}"><meta name="twitter:image" content="${e(publicOrigin)}/assets/social-card.svg"><script type="application/ld+json">${JSON.stringify(structuredData(page, publicOrigin, !unavailablePage)).replace(/</g, "\\u003c")}</script>`;
  html = html.replace("</head>", social + "</head>");
  const documentPaths = [
    "/browser-guide/",
    "/browser-downloader/",
    "/android-downloader/",
    links.faq,
    links.how,
    links.privacy,
    links.terms,
    "/eula/",
    "/contact/",
    "/api-guide/",
    "/webmasters/",
    "/advertising/",
  ];
  if (documentPaths.includes(path)) {
    const start = html.indexOf('<main id="main">'),
      end = html.indexOf("</main>", start);
    html =
      html.slice(0, start) +
      `<main id="main"><div class="content document-page"><h1 id="page-title">${e(page.heading)}</h1>${content(page)}</div></main>` +
      html.slice(end + 7);
  } else {
    const start = html.indexOf('<div class="content editorial');
    if (start !== -1) {
      const contentStart = html.indexOf(">", start) + 1,
        end = html.indexOf("</main>", contentStart);
      html =
        html.slice(0, contentStart) +
        (directOnly
          ? `<article class="seo-article"><p class="content-intro">Paste a direct HTTPS link to a media file hosted on one of the configured domains. SaveVideos checks the file before offering a download.</p><section><h2>Supported links</h2><p>This deployment accepts direct media file URLs only. Social platform downloads and file conversions are unavailable because their required processing components are not installed.</p></section><section><h2>How to download</h2><ol class="download-steps"><li>Copy the HTTPS address of a direct media file.</li><li>Paste the address and select Download.</li><li>Review the detected file and save it.</li></ol></section><p class="review-note"><a href="${links.privacy}">Privacy and temporary files</a></p></article>`
          : content(page)) +
        "</div>" +
        html.slice(end);
    } else if (unavailablePage) {
      html = html.replace("</main>",
        `<article class="seo-article"><h2>Other ways to save your media</h2><p>Check the original post for a download option. If you own the video, you can also export it from your account or ask the creator for a copy.</p><p><a href="/">Check supported links</a> or <a href="${links.how}">read the download guide</a>.</p></article></main>`);
    } else
      html = html.replace(
        "</main>",
        `<section class="content supplementary-guide">${content(page)}</section></main>`,
      );
  }
  if (!html.includes('class="breadcrumbs') && path !== "/")
    html = html.replace(
      '<main id="main">',
      `<main id="main"><nav class="breadcrumbs content" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">›</span><span>${e(page.heading)}</span></nav>`,
    );
  html = html.replace(
    "The original media download workflow is available on the home page.",
    "Choose the file above to start conversion.",
  );
  html = html.replace(
    "This route recreates the converter page structure discovered on the reference site. ",
    "",
  );
  if (path === links.ttmp4)
    html = html.replace('id="download-form"', 'id="download-form" data-media-mode="mp4"')
      .replace('type="submit">Download</button>', 'type="submit">Get MP4</button>')
      .replace('placeholder="Paste your video link here"', 'placeholder="Paste a TikTok video link"');
  if (path === links.mp3 || path === "/tiktok-to-mp3/")
    html = html
      .replace(
        'id="download-form"',
        'id="download-form" data-media-mode="audio"',
      )
      .replace(
        'type="submit">Download</button>',
        'type="submit">Convert to MP3</button>',
      );
  html = html.replaceAll(
    'aria-label="Reference services"',
    'aria-label="Video and caption tools"',
  );
  const converter = conversionForPage(path);
  if (converter) {
    const profile = conversionProfiles[converter];
    const panel = `<section class="conversion-panel" aria-label="${e(profile.name)}"><form id="conversion-form" data-tool="${converter}"><label for="conversion-file">Choose ${profile.accept.map((x) => x.toUpperCase()).join(" / ")} videos (up to 5 files, 100 MiB total)</label><input id="conversion-file" type="file" multiple name="file" accept="${profile.accept.map((x) => "." + x).join(",")}" required>${converter === "mp4-to-gif" ? '<div class="gif-options"><label>Start in seconds <input type="number" name="start" value="0" min="0" max="86400" step="0.1"></label><label>Duration in seconds <input type="number" name="duration" value="10" min="1" max="30" step="0.1"></label></div>' : ""}<p id="convert-selection" class="convert-selection" aria-live="polite"></p><div class="convert-actions"><button id="convert-submit" type="submit" disabled>Convert to ${profile.extension.toUpperCase()}</button><button id="convert-clear" type="button" hidden>Clear selection</button><button id="convert-cancel" type="button" hidden>Cancel conversion</button></div><p id="convert-status" role="status" aria-live="polite"></p><div id="convert-result"></div></form></section>`;
    html = html.replace(
      /<section class="conversion-panel"[\s\S]*?<\/section>/,
      panel,
    );
    html = html.replace(
      "</head>",
      '<script src="/converter.js?v=4" defer></script></head>',
    );
    html = html.replace(
      /<p class="notice">Conversion is not implemented\.[\s\S]*?<\/p>/,
      "",
    );
  }
  return html;
}
