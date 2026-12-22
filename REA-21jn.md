# SaveVideos public site comparison

## Scope and observed evidence

REA captured five public pages in a clean Chromium session at 1280 × 720. Each observation used the rendered DOM, final URL and accessibility tree. No reference-site form was submitted. The evidence covers navigation and visible controls. Server code, source availability, quotas and processing internals remain unknown.

- https://en1.savefrom.net/21jn/ — `ev_7a89b786704dd2333ddd64ebbadee34e2d13ffe5ce82dc5dc82b891759373ed8`
- https://en1.savefrom.net/1-youtube-video-downloader-26it/ — `ev_534e3da49eeaeaa5fb62cbe10695f952992de3fd12898212503ef391e5a7f243`
- https://en1.savefrom.net/17wR/download-from-tiktok — `ev_67314d93d6717ca7726871dc76b2012d9207482ca7eccadfb200a7d4dd5b1d5a`
- https://en1.savefrom.net/108-mp4-to-mp3.html — `ev_a9766ba569b9c432ae06f216321e9e736d3cbc3ad4c03c7ccfe42f82737f9d2b`
- https://en1.savefrom.net/114-youtube-subtitles-download-1sl.html — `ev_418ed57fff6230cd276acd3327287bebec2575b360756ed48330c785462b8c1e`

## Findings and implementation

| Area | Observation | SaveVideos response |
| --- | --- | --- |
| Navigation | The home page linked 40 distinct same-site destinations beyond home. 22 paths matched directly and 18 differed by version or slug. | Map those 18 paths and both forms of /21jn to canonical destinations. Keep old URLs out of the sitemap. |
| Download form | YouTube and TikTok use a URL field with platform-specific content. | Retain source validation, session-bound downloads and distinct MP4 and MP3 outputs. Keep one TikTok video destination. |
| Directory | Platform, caption and conversion links share navigation. | Add /tools/ with searchable groups, a visible result count and ordinary links when scripting is off. |
| Subtitles | The caption widget offers a timestamp checkbox. | Add optional time prefixes to TXT exports and transcript previews. Keep SRT and VTT timing intact. |
| File conversion | The MP4 to MP3 file input accepts multiple selections. | Use sequential processing, individual save links, cancellation and per-file errors. The five-file and 100 MiB aggregate limits are SaveVideos choices. |
| Browser and mobile | The reference promotes an extension and mobile installation. | Provide browser-only instructions, an Android guide and /browser-guide/ for locating saved files. No third-party software, ratings or endorsement badges were imported. |
| Content | The production crawl exposed a repeated converter heading, outdated local-build wording and mixed tool availability descriptions. | Correct the converter title, link the guides, update format descriptions and keep availability dependent on installed components. |

## Verification

The initial crawl checked 42 SaveVideos paths including aliases. After changes the catalog and home comprise 44 paths. Test the additional 20 redirects separately. Check mobile navigation and filtering, two conversion outputs and a timestamped TXT sample. A successful page response alone does not verify the upstream provider. Manual review is still needed for third-party media restrictions, accessibility with assistive technology and any future native installer.
