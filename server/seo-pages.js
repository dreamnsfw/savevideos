// Original English copy, based on current product capabilities and research in audit/seo.
import { conversionProfiles } from "./conversion.js";
// Search volumes guide priorities; they are never shown as promises or ratings.
const P = {
  home: "/",
  youtube: "/youtube-video-downloader/",
  mp3: "/youtube-music-downloader/",
  mp4: "/youtube-to-mp4/",
  shorts: "/youtube-shorts-downloader/",
  instagram: "/instagram-video-downloader/",
  reels: "/instagram-reels-downloader/",
  tiktok: "/tiktok-video-downloader/",
  ttmp4: "/tiktok-to-mp4/",
  subtitles: "/youtube-subtitles/",
  transcript: "/youtube-transcript/",
  how: "/how-to/",
  faq: "/faq/",
  privacy: "/privacy-policy/",
  terms: "/terms/",
  install: "/browser-downloader/",
};
export const links = P;
export const REVIEWED = "2026-10-23";
const pages = new Map();
function add(
  path,
  title,
  heading,
  description,
  intro,
  sections = [],
  faq = [],
  related = [P.home, P.how, P.faq],
  eligible = true,
) {
  pages.set(path, {
    path,
    title,
    heading,
    description,
    intro,
    sections,
    faq,
    related,
    eligible,
    canonical: path,
  });
}
const s = (heading, ...paragraphs) => ({ heading, paragraphs });
const q = (question, answer) => ({ question, answer });
const limits =
  "Only public, accessible media is supported. Private accounts, live streams, playlists and protected files are outside this downloader. A creator can remove a video or change its availability after you copy its link.";
add(
  P.home,
  "Video Downloader: MP4, MP3 & Captions",
  "Online Video Downloader",
  "Use SaveVideos to download public YouTube, Instagram and TikTok videos. Choose available MP4 quality, original-language MP3 audio, or published captions.",
  "Save a public video, keep its original-language audio, or download its published captions. Paste a supported video link above; the result shows the title, duration and actual file choices before you download.",
  [
    s(
      "Choose the right downloader",
      "YouTube supports source-provided MP4 video qualities including the best compatible resolution below 360p when higher resolutions are unavailable, plus MP3 audio. Higher video qualities may arrive as separate audio and video streams; this tool combines compatible tracks before saving the file.",
      "Use Instagram Video for one Reel or post, or Instagram Stories for an active public video Story. TikTok accepts a full public video URL. Choose MP4 for video or MP3 for audio. Photos, private profiles and collections are outside these tools.",
    ),
    {
      heading: "What each file option gives you",
      table: [
        ["Option", "What you save", "What to check"],
        [
          "MP4 video",
          "Video with an audio track",
          "The offered quality belongs to the source; higher resolution is not invented.",
        ],
        [
          "MP3 audio",
          "Audio converted from a public YouTube track",
          "The original language is preferred before a dub.",
        ],
        [
          "SRT or VTT",
          "Published captions with timing",
          "Choose an available language and check automatic-caption accuracy.",
        ],
        [
          "TXT transcript",
          "Caption text without cue timing",
          "This reads existing captions; it does not transcribe an uncaptioned video.",
        ],
      ],
    },
    {
      heading: "How to download a video online",
      steps: [
        "Copy the link of one public video, not a channel, playlist or profile.",
        "Paste the complete HTTPS URL and select Download. Wait for the source check to finish.",
        "Review the title, duration and format. Choose video quality or MP3, then save the file.",
      ],
      id: "how-to",
    },
    s(
      "Quality, language and device compatibility",
      "A 1080p option is offered only when a compatible source stream is available within the file limit. There is no 300p source setting: the list can offer the best compatible lower resolution when higher resolutions are unavailable. If a higher quality takes longer, the server may be transferring and combining two tracks.",
      "MP3 is a real audio conversion, not an M4A file with a different extension. For multilingual YouTube videos the selector prefers a track identified as original. The MP3 label shows its language when the source provides it. Review that label before downloading.",
    ),
    s(
      "When a link cannot be downloaded",
      "An expired media URL, a verification challenge, a removed post or a private account can prevent a download. Retry the original video-page URL to request fresh links. Lowering the quality can help with the file-size limit, but it cannot make private or unavailable content public.",
      limits,
    ),
    s(
      "What happens to your files",
      "Direct media and combined video streams are relayed to your browser. TikTok uses a temporary private cache. YouTube quality merging and MP3 conversion use temporary server files that are deleted after transfer; abandoned processing files are cleaned while the server runs. Download jobs are linked to your browser session and expire after five minutes.",
    ),
  ],
  [
    q(
      "Can I download from every website?",
      "No. The supported social sources are public YouTube videos, single Instagram videos and full TikTok video links. Direct file URLs also require a configured HTTPS host.",
    ),
    q(
      "Do I need an app or browser extension?",
      "No installation is required for this web interface. SaveVideos Helper is optional on desktop Chrome. No Android APK is required.",
    ),
    q(
      "Does a subtitle download include the video?",
      "No. The subtitle tool saves caption text as SRT, VTT or TXT. Use the video downloader for MP4.",
    ),
  ],
  [P.youtube, P.mp3, P.instagram, P.tiktok, P.subtitles, P.transcript],
);
add(
  P.youtube,
  "YouTube Video Downloader: MP4 Quality & MP3 Audio",
  "YouTube Video Downloader",
  "Download a public YouTube video as MP4 or save original-language MP3 audio. Review available quality, duration and captions before saving.",
  "Paste a single public YouTube watch link, Short or youtu.be URL. Review its thumbnail and duration, then choose a source-provided MP4 quality or original-language MP3 audio.",
  [
    {
      heading: "Download a YouTube video in three steps",
      steps: [
        "Copy a public youtube.com/watch, youtube.com/shorts or youtu.be video link.",
        "Paste it above and wait for the available formats. Confirm that the title matches your video.",
        "Select an MP4 quality, then Download file. Keep the page open while a higher quality is prepared.",
      ],
      id: "how-to",
    },
    s(
      "Which MP4 quality should you choose?",
      "360p makes a smaller download when that combined stream exists. Available 480p, 720p or 1080p tracks can preserve more of the source detail, but require more bytes. The list starts at 360p; this tool does not upscale a low-resolution video.",
      "YouTube often serves high-resolution video separately from audio. Compatible AVC video and M4A audio are combined into an MP4 without re-encoding the video. An option can be unavailable when the tracks exceed the size limit or the source declines access.",
    ),
    s(
      "Keep the original audio language",
      "Some videos include automatic dubs. A larger audio track is not necessarily the original language. The downloader uses the source original-language marker before bitrate or file size for MP3 and separate-track video merging. If the label identifies a language you do not expect, check the video itself before saving.",
    ),
    s(
      "MP4, MP3 or captions?",
      "Choose MP4 when you need both picture and sound. Choose MP3 when you need only the audio. Published captions are a separate resource: SRT and VTT keep cue timing, while a TXT transcript contains the words without that timing. A video download does not automatically contain a subtitle file.",
    ),
    s(
      "Download problems and limits",
      "Submit the video-page link again when a job expires; do not reuse an old media URL from a previous result. A brief failure of one quality should not prevent an available alternative from being checked. The default YouTube download limit is 512 MiB for the input tracks together and for the prepared output. Available disk space is checked before preparation. Only one media preparation runs at a time.",
      limits,
    ),
  ],
  [
    q(
      "Is 1080p available for every video?",
      "No. It must be present in the source and compatible with the supported audio/video combination and size limit.",
    ),
    q(
      "Why does a download take longer after I choose HD?",
      "The server may have to retrieve separate video and audio tracks and combine them before it sends the finished MP4.",
    ),
    q(
      "Can I download an entire playlist?",
      "No. Submit one public video at a time; playlist and channel downloads are not supported.",
    ),
  ],
  [P.mp4, P.mp3, P.shorts, P.subtitles, P.transcript],
);
add(
  P.mp3,
  "YouTube to MP3: Download Original-Language Audio",
  "YouTube to MP3 — Original-Language Audio",
  "Convert a public YouTube audio track to a real MP3 file. Prefer the original language over a dub and review the language label before downloading.",
  "Save the audio of a public YouTube video as MP3. The result identifies the selected audio language when available, so you can distinguish the original recording from an alternate dub.",
  [
    {
      heading: "How to save YouTube audio as MP3",
      steps: [
        "Paste one public YouTube video or Short URL.",
        "Review the video title and the MP3 language label. The original-language track is preferred.",
        "Choose Download file and wait for conversion to finish. Save the resulting .mp3 file.",
      ],
      id: "how-to",
    },
    s(
      "Why the original language matters",
      "YouTube can offer several audio languages for one video. English may be a dub even when the title and original speech are Arabic. This tool reads language and original-track information supplied by the source; it does not choose a language by taking the largest file.",
      "If a source does not identify the language clearly, a language cannot be guaranteed from the title alone. The tool does not translate speech or generate a new voice. Check the displayed track language against the video you intended to save.",
    ),
    s(
      "A real MP3 conversion",
      "The server retrieves an accessible audio track, then encodes an MP3 file. It does not simply rename an M4A extension. Conversion makes the file useful for players that accept MP3, but it cannot recover detail missing from the original audio. A high output bitrate is not proof of a better source recording.",
    ),
    s(
      "MP3 or a text transcript?",
      "MP3 keeps sound, including speech, music and pauses. A transcript keeps written words from existing captions. If you want searchable notes rather than an audio recording, use the transcript page. If you need synchronized lines for a player, choose subtitles.",
    ),
    s(
      "Why an MP3 conversion can fail",
      "A private video, missing public audio track, source challenge or file-size limit can stop preparation. Submit the original video URL again to refresh an expired job. Another conversion may already be running; retry after that operation finishes. Uploaded files and protected music-library downloads are not supported here.",
    ),
  ],
  [
    q(
      "Why was an earlier MP3 in another language?",
      "A video may contain dubbed audio. The current selector prioritizes the original-language marker instead of picking the largest audio track.",
    ),
    q(
      "Does this create an MP3 from a Spotify or Apple Music link?",
      "No. This page accepts a public YouTube video URL; other music services are not connected.",
    ),
    q(
      "Can I save audio from a video without captions?",
      "Yes, when a public audio track is available. MP3 extraction does not depend on a caption track.",
    ),
  ],
  [P.youtube, P.transcript, P.subtitles, P.mp4],
);
add(
  P.subtitles,
  "YouTube Subtitle Downloader: SRT, VTT & TXT",
  "Download YouTube Subtitles as SRT, VTT or TXT",
  "Download published YouTube captions as SRT, VTT or TXT. Choose an available language, identify automatic captions, and keep the source timing.",
  "Get the caption tracks already published for a public YouTube video. Choose the language and file format you need; this tool retrieves existing subtitles rather than generating a transcript from uncaptured speech.",
  [
    {
      heading: "How to download YouTube subtitles",
      steps: [
        "Paste a public video or Short link and select Find captions.",
        "Choose a caption language. Original and automatically generated tracks are labelled when the source identifies them.",
        "Choose SRT, VTT or TXT, then Download subtitles. Check the saved file in your editor or player.",
      ],
      id: "how-to",
    },
    {
      heading: "SRT vs VTT vs TXT",
      table: [
        ["Format", "Contains timing?", "Useful for"],
        [
          "SRT",
          "Yes, numbered cues and comma-separated milliseconds",
          "Subtitle workflows that accept SubRip files.",
        ],
        [
          "VTT",
          "Yes, WebVTT cues with a WEBVTT header",
          "Web video players and tools supporting WebVTT.",
        ],
        [
          "TXT",
          "No cue timing",
          "Reading, searching and copying the caption words.",
        ],
      ],
    },
    s(
      "Manual captions, automatic captions and translations",
      "A creator may upload a caption track, or YouTube may make an automatic one available. Automatic captions can mishear names, accents or overlapping speakers. Downloading a track does not correct those mistakes. Proofread the words and timing before publishing them.",
      "Only languages returned for that video are listed. An available translated track is not the same as the original speech language. Choose the original language for faithful notes, or an available translation when that is what your project needs.",
    ),
    s(
      "What if the video has no captions?",
      "Not every video has a public caption track. If the source returns none, the tool reports that limitation rather than making up subtitle text. A video can play normally while its captions remain unavailable to this service. This build does not run speech recognition to fill the gap.",
    ),
    s(
      "Use captions without mixing up the files",
      "A subtitle download does not include video or audio. Save the MP4 separately if you need an offline media file, then load its subtitle in a compatible player. If you only need the words, the transcript page offers a text preview and a copy button. Keep permission to reuse the caption text separate from permission to watch the video.",
    ),
  ],
  [
    q(
      "Does SRT include the video?",
      "No. SRT is a text file of subtitle cues and timing. It must be used with a separate video or subtitle workflow.",
    ),
    q(
      "Why is a caption language missing?",
      "The page lists public tracks returned by the source for that particular video. It cannot create a track that the source does not provide.",
    ),
    q(
      "Can I remove timing from the subtitles?",
      "Choose TXT and leave Include timestamps unchecked for plain text. Enable it to add the start time of each line. Choose SRT or VTT to synchronize subtitles with a player.",
    ),
  ],
  [P.transcript, P.youtube, P.mp3],
);
add(
  P.transcript,
  "YouTube Transcript: Read, Copy & Download TXT",
  "YouTube Transcript — Read, Copy or Download",
  "Read a public YouTube caption transcript, choose its language, copy the text, or download TXT. Existing captions are required; no audio transcription.",
  "Read a published YouTube caption track as text. Choose a language, add optional timestamps and copy the transcript or download it as a TXT file.",
  [
    {
      heading: "How to get a YouTube transcript",
      steps: [
        "Paste one public YouTube URL and select Find captions.",
        "The transcript opens automatically. Select a different language or turn on timestamps to update the preview.",
        "Read the preview, use Copy transcript, or download the TXT file.",
      ],
      id: "how-to",
    },
    s(
      "A transcript is not a new speech-to-text recording",
      "This tool reads published caption data. It does not listen to a video and invent missing words. If a creator uploaded subtitles, those words are available when the source exposes the track. If the only track is automatic, its recognition mistakes remain in the downloaded text.",
    ),
    s(
      "Read and quote the text accurately",
      "Turn on timestamps to find a passage in the video before quoting it. Check the wording against the recording because captions may omit punctuation or speaker labels.",
      "For research notes, keep the video URL and the caption language with your copy. If you need exact cues for a subtitle editor, download SRT or VTT instead of TXT. This page does not generate summaries, translations or citations for you.",
    ),
    s(
      "Original language and translated captions",
      "The transcript language comes from the chosen caption track. It is separate from the audio language selected for MP3 or video merging. Review the original or automatic label before copying, especially on a video with multiple languages.",
    ),
    s(
      "When copying or fetching fails",
      "Your browser may require clipboard permission. If copying is blocked, select the preview text and use your device copy command. If the download job expires, submit the video URL again. Missing captions, source verification and private videos cannot be fixed by choosing a different text file extension.",
    ),
  ],
  [
    q(
      "Can I get text from a video with no captions?",
      "Not with this caption-based tool. It does not generate speech-to-text for an uncaptioned video.",
    ),
    q(
      "Does the transcript include timestamps?",
      "TXT omits subtitle cue timing. Use the subtitle downloader for timestamped SRT or VTT.",
    ),
    q(
      "Does this summarize the video?",
      "No. It preserves the text supplied in the selected caption track rather than generating a summary.",
    ),
  ],
  [P.subtitles, P.mp3, P.youtube],
);
add(
  P.tiktok,
  "TikTok Video Downloader",
  "TikTok Video Downloader",
  "Paste a public TikTok link to save a video or choose audio only. Learn which links work and how to find your download on your phone.",
  "Paste the full link to a public TikTok video and save its available MP4 file. Confirm the title and actual media result before downloading; no account password or browser extension is required.",
  [
    {
      heading: "How to download a TikTok video",
      steps: [
        "Open one public TikTok video and copy its full video URL. It should contain /@username/video/ followed by the video ID.",
        "Paste that full HTTPS link above and select Download. Keep the page open while the public page is checked.",
        "Choose the returned MP4 option and save the file to your device.",
      ],
      id: "how-to",
    },
    s(
      "Use a video link, not a profile or short redirect",
      "A profile address does not identify a single video. This integration expects a full www.tiktok.com/@user/video/ID link. A shortened share address is not accepted as a substitute: open it in your browser and copy the resolved full video URL. Multi-photo posts, collections and profile downloads are not supported.",
    ),
    s(
      "Saving on iPhone, Android, Windows or Mac",
      "The tool runs in a browser. On a phone, check the browser download area and your file manager after saving. A saved file is not always placed in Photos or Gallery automatically; use your device sharing or save controls if you want to move it. On a computer, check the browser configured download folder.",
      "There is no APK or helper extension supplied by this independent application. An extension advertisement or installer is not a required step in this download workflow.",
    ),
    s(
      "Video quality and watermark expectations",
      "The tool retrieves the media the public source makes available; it does not generate missing resolution or remove a logo from the video pixels. A file labelled MP4 describes its container, not a guarantee of HD quality or a watermark-free picture. Review the actual saved file rather than relying on a universal quality claim.",
    ),
    s(
      "TikTok errors, processing and privacy",
      "A removed, private or restricted post may not have an accessible file. Source changes and verification can also stop the request. This browser-based source has a 32 MiB file limit and a bounded processing time; a large or unavailable video can therefore fail even when a smaller public video works.",
      "The server uses a separate anonymous browser context and temporary media storage, not your signed-in TikTok profile. It does not ask for your credentials or reuse your personal browser cookies. Submit a fresh full video link if an older download job expires.",
    ),
  ],
  [
    q(
      "Can I paste a TikTok profile link?",
      "No. Use a full URL identifying one public video. Profiles, collections and multi-photo posts are not supported.",
    ),
    q(
      "Does it always remove the TikTok watermark?",
      "No. The downloader retrieves an available source file and does not edit out watermarks or promise that every source file is watermark-free.",
    ),
    q(
      "Can I download TikTok audio as MP3 here?",
      "Yes. Choose TikTok MP3 below the download form to save the soundtrack from the same public video.",
    ),
  ],
  [P.ttmp4, "/tiktok-to-mp3/", "/browser-guide/", P.faq],
);
add(
  P.instagram,
  "Instagram Video Downloader: Reels & Single Posts",
  "Instagram Video Downloader for Reels and Posts",
  "Download an accessible public Instagram Reel or single video post as MP4. Check supported links, device steps and limits for Stories and private accounts.",
  "Save an accessible public Instagram Reel or single video post. Paste its video-page URL, confirm the result and download the source MP4 without entering an Instagram password.",
  [
    {
      heading: "How to save an Instagram video",
      steps: [
        "Copy the link to one public Reel or video post. Use an instagram.com/reel/ or instagram.com/p/ video URL.",
        "Paste the link into the form and select Download. Check that the returned title matches the post.",
        "Save the available MP4 file and check your browser downloads.",
      ],
      id: "how-to",
    },
    s(
      "Reels, posts, photos and Stories are different",
      "Paste a single Reel or video post here. For an active public Story, choose Instagram Stories from the tool menu. This page cannot select an item from a carousel, save photos or browse private profiles.",
    ),
    s(
      "Original files and quality claims",
      "Instagram can serve different versions of a video. This tool returns an accessible progressive MP4, not a newly enhanced or upscaled copy. It does not claim a resolution that the source has not supplied. A watermark already present in the picture is not removed by downloading the file.",
    ),
    s(
      "Find the file on your phone or computer",
      "On a desktop browser, look in the download folder selected in browser settings. On iPhone or Android, open the browser download list or file manager first. Moving a video to Photos or Gallery is a separate device action and can vary between browsers.",
    ),
    s(
      "Why a public Reel can still fail",
      "A post may be deleted, restricted, changed to private or temporarily unavailable to the source extractor. Public viewing in a signed-in app does not guarantee that an anonymous server can retrieve its media. Re-submit the original post URL if a job expires. This tool never requests account credentials to get around a restriction.",
    ),
  ],
  [
    q(
      "Can I download a private Instagram Reel?",
      "No. This integration only attempts accessible public video posts and does not use your Instagram login.",
    ),
    q(
      "Are photo carousels supported?",
      "No. Multi-item collections and photo-only posts are not supported by this single-video integration.",
    ),
    q(
      "Do I need to install an Instagram downloader app?",
      "No. The supported workflow runs in your browser; this build does not distribute a mobile app.",
    ),
  ],
  [P.reels, P.tiktok, P.how, P.faq],
);
// Distinct search intent: these guides share an underlying tool, not identical copy.
add(
  P.mp4,
  "YouTube to MP4: Choose Video Quality & Audio",
  "Save YouTube Videos as MP4",
  "Choose an available YouTube MP4 quality with sound. Understand source resolution, separate audio tracks, file size and the difference between MP4 and MP3.",
  "MP4 is a video container. This page saves a public YouTube video with an audio track; choosing MP4 does not by itself guarantee a specific resolution.",
  [
    s(
      "Match resolution to your use",
      "Choose a smaller available quality for a compact offline copy, or a higher source quality when you need more picture detail. The current list starts at 360p. Missing 720p or 1080p options cannot be generated by renaming a file or increasing its displayed bitrate.",
    ),
    s(
      "Why MP4 can require two source files",
      "A source may offer video-only AVC and a separate M4A audio track. Compatible tracks are combined into a playable MP4 without re-encoding the video. The original-language audio is preferred over alternate dubs, and the combined inputs must remain within the size limit.",
    ),
    s(
      "MP4 compared with audio and subtitle files",
      "MP3 contains audio only. SRT and VTT contain timed text only. Saving an MP4 does not automatically provide separate captions. Use the matching tool when your goal is audio notes or a subtitle file.",
    ),
    {
      heading: "Save the correct MP4",
      steps: [
        "Paste a single public YouTube URL.",
        "Review the title, duration and offered resolution.",
        "Choose MP4, save the file and test both sound and picture.",
      ],
      id: "how-to",
    },
  ],
  [
    q(
      "Does MP4 always mean 1080p?",
      "No. MP4 identifies a container. The resolution belongs to the source stream and is shown separately when available.",
    ),
  ],
  [P.youtube, P.mp3, P.subtitles],
);
add(
  P.shorts,
  "YouTube Shorts Downloader: Save MP4 or MP3",
  "YouTube Shorts Downloader",
  "Save a public YouTube Short as an available MP4 or original-language MP3. Use its single-video link and keep the source aspect ratio.",
  "A YouTube Short has a single-video URL just like a longer upload. Paste its /shorts/ link to review the available media rather than downloading a channel or Shorts feed.",
  [
    s(
      "Use the Short itself",
      "Copy youtube.com/shorts/ followed by the video ID, or its equivalent watch link. A feed URL, channel or playlist is not a supported individual video. A tracking parameter on a share link is not a separate video quality.",
    ),
    s(
      "Portrait video and quality",
      "Downloading preserves the source picture; it does not crop a vertical Short into landscape or invent detail. The listed quality describes a source stream. Available higher MP4 qualities may be combined with separate original-language audio.",
    ),
    s(
      "A Short can have captions too",
      "If its source exposes a caption track, use the subtitle or transcript page for the words. MP3 saves the audio, while TXT saves caption text. Neither is a substitute for the picture in an MP4.",
    ),
    {
      heading: "Download one public Short",
      steps: [
        "Open the individual Short and copy its full link.",
        "Paste the URL and review the media title and duration.",
        "Choose an available MP4 or MP3 option and save it.",
      ],
      id: "how-to",
    },
  ],
  [
    q(
      "Can I download a whole Shorts feed?",
      "No. Submit one public Short at a time; feeds and channels are outside this tool.",
    ),
  ],
  [P.youtube, P.mp3, P.subtitles],
);
add(
  P.reels,
  "Instagram Reels Downloader: Save a Public Reel",
  "Download a Public Instagram Reel",
  "Save one accessible public Instagram Reel as MP4. Learn how Reel URLs differ from profiles, Stories, carousels and photo posts.",
  "A Reel download starts with the link to an individual public video. A profile address or Story link does not identify the same resource.",
  [
    s(
      "Copy the Reel URL",
      "Open the particular Reel and copy its instagram.com/reel/ link. Keep the post identifier intact. A URL to a profile grid is not a batch download request, and a photo carousel cannot be treated as one MP4.",
    ),
    s(
      "What the saved Reel contains",
      "The file is an available progressive MP4. The downloader does not edit the image, add resolution or remove a logo already burned into the video. Check the saved clip and audio before using it in another project.",
    ),
    s(
      "Where a mobile browser saves a Reel",
      "Check browser downloads and the device file manager. A file may need a separate save or share action to appear in the photo library. This page does not require an APK or an Instagram login.",
    ),
    {
      heading: "Save one Reel",
      steps: [
        "Copy one public Reel link.",
        "Paste it above and check the result title.",
        "Download the MP4 and locate it in your browser downloads.",
      ],
      id: "how-to",
    },
  ],
  [
    q(
      "Can this view or download an entire Instagram profile?",
      "No. This page handles an individual accessible public video, not profile browsing or bulk collection.",
    ),
  ],
  [P.instagram, P.tiktok, P.faq],
);
add(
  P.ttmp4,
  "TikTok to MP4 – Download Videos Online",
  "TikTok to MP4",
  "Download a public TikTok video as an MP4 file. Preview the clip, check its size and duration, then save the video with its available audio.",
  "Choose MP4 when you want to keep the moving picture and soundtrack together. Paste the full link to one public TikTok post and check the preview before saving.",
  [
    s(
      "Container and picture quality",
      "MP4 is a container, not a promise of HD resolution. The source determines the available picture and sound. This service does not upscale, crop or remove marks from the video pixels.",
    ),
    s(
      "One complete public video",
      "Short share redirects, profiles, playlists and photo collections are not supported by this workflow. Open a shared short link in your browser and copy the full resolved video address first. The browser-source file limit is 32 MiB.",
    ),
    s(
      "Where to find your MP4",
      "On iPhone, open Downloads in Files. To keep the clip in Photos, open it and look for Save Video in the share menu. On Android, open Downloads in your file manager. On a computer, open the browser download list and select the folder beside the file.",
    ),
    {
      heading: "Save the MP4",
      steps: [
        "Copy the full link to one public TikTok video.",
        "Paste it above and select Get MP4. Check the preview and duration to confirm the clip.",
        "Select Download MP4 and open the saved file to check playback.",
      ],
      id: "how-to",
    },
  ],
  [
    q("Will a vertical TikTok clip stay vertical?", "Yes. SaveVideos keeps the source dimensions. A portrait video can have empty space on either side when played on a wide screen."),
    q("Why is my MP4 silent?", "Check the player volume and try the original post. If the available file has no audio track, saving it as MP4 cannot restore the missing sound."),
  ],
  [P.tiktok, "/tiktok-to-mp3/", "/mp4-to-mp3/", "/browser-guide/"],
);
add(
  "/ssyoutube/",
  "ssYouTube Links: Use a Public YouTube Video URL",
  "Using a YouTube Link Without a URL Shortcut",
  "Understand ssYouTube-style links and use a normal public YouTube URL with this browser downloader. No hostname shortcut or helper extension is required.",
  "Some downloader guides suggest editing a video hostname. This independent tool instead accepts the original public YouTube video address.",
  [
    s(
      "Keep the original video link",
      "Use youtube.com/watch?v=VIDEO_ID, a /shorts/ URL or youtu.be/VIDEO_ID. Adding characters to a hostname changes the website you visit; it is not a YouTube format or a resolution setting. This build does not operate an ss-prefixed domain.",
    ),
    s(
      "Choose a format after checking the source",
      "Paste the normal link above and wait for the media result. Select an actual MP4 quality or MP3 audio. A changed hostname cannot make a private video public or restore an expired source file.",
    ),
    s(
      "No extension required",
      "You can use this browser page directly. A helper installer mentioned by another service is a separate product, not a requirement of this application.",
    ),
  ],
  [],
  [P.youtube, P.mp3, P.how],
);
add(
  "/youtube-downloader-iphone/",
  "Save YouTube Videos on iPhone: Browser Download Guide",
  "Save a Public YouTube Video on iPhone",
  "Use a browser to save an available public YouTube MP4 on iPhone. Find browser downloads, check the file and move it to Photos when supported.",
  "You can start the supported download in a mobile browser. Downloading a file and adding it to the iPhone photo library are separate actions.",
  [
    s(
      "Start with a public video URL",
      "Copy one YouTube video or Short link, open this page in your browser and paste it above. Choose an available quality with a manageable file size. Keep the browser tab open while separate video and audio tracks are prepared.",
    ),
    s(
      "Find the downloaded file first",
      "Use your browser download list and the Files app to locate the saved MP4. The chosen download location can depend on browser settings. Open the file to check playback before attempting to move it elsewhere.",
    ),
    s(
      "Moving a video to Photos",
      "If your device offers a Save Video action in its share controls for that file, you can use it. Availability depends on the file and device. This tool does not promise that a browser download automatically appears in Photos or that every codec is accepted.",
    ),
    s(
      "Audio and text on a phone",
      "Choose MP3 for audio-only listening, or the transcript page for words you can copy. Those outputs are different from a video file. Private or restricted content is not made accessible by using a different device.",
    ),
  ],
  [],
  [P.youtube, P.mp3, P.transcript],
);
add(
  "/youtube-downloader-android/",
  "YouTube Downloads on Android: No APK Required",
  "Download Public YouTube Videos on Android",
  "Save an available public YouTube MP4 or MP3 in your Android browser. No APK is distributed here; use browser downloads to locate the finished file.",
  "Use the browser downloader on Android without installing an APK from this project. This page is a browser workflow, not an Android application download.",
  [
    s(
      "Use the page directly",
      "Paste one public YouTube link, review the title and choose MP4 or original-language MP3. Higher video qualities need more data and can take time to prepare. Keep the tab available until the browser saves the file.",
    ),
    s(
      "Locate and check the result",
      "Open the browser download list or your device file manager. A media app may scan the downloaded file later; that does not mean the transfer failed. Test the file directly before moving or renaming it.",
    ),
    s(
      "Avoid confusing app names with download support",
      "This independent build does not publish an Android package, request device administrator access or require a helper extension. Another website using a similar name does not establish a relationship with this project.",
    ),
  ],
  [],
  [P.youtube, P.mp3, P.how],
);
// Guides for unimplemented resources: useful distinctions, explicit availability and noindex.
const unavailable = [
  [
    "/facebook-video-downloader/",
    "Facebook Video Downloads: Availability Guide",
    "Facebook video downloads",
    "A Facebook post can contain a video, photos, a live stream or several attachments. A saved post inside an account is not necessarily a downloaded media file.",
    "This build has no Facebook extraction integration. It cannot turn a Facebook share URL into an MP4, even when the post is visible in your signed-in browser.",
    "If a creator or an official interface offers a download control for a video you may save, use that available control. Keep private group posts, messages and account credentials outside this downloader.",
  ],
  [
    "/dailymotion-video-downloader/",
    "Dailymotion Download Guide: Links & Access",
    "Dailymotion downloads",
    "A Dailymotion page address identifies a hosted video, while an expiring media URL identifies one delivery resource. They are not interchangeable file formats.",
    "Dailymotion page extraction is not connected here. A direct media URL works only when its exact HTTPS host is enabled by the operator.",
    "Regional availability, uploader settings and account access can affect playback and file access separately. This application does not use a login or bypass those restrictions.",
  ],
  [
    "/vimeo-video-downloader/",
    "Vimeo Download Guide: Owner-Enabled Files",
    "Vimeo downloads",
    "A Vimeo video can have owner-controlled download permissions. Public playback metadata alone does not prove that a downloadable original file is available.",
    "This build does not expose a Vimeo download integration. A tested metadata response was not a successful media-file download.",
    "Look for the download option made available by the owner or use an authorized owner workflow. A private file API requires proper access; copying a player configuration is not a substitute.",
  ],
  [
    "/vk-video-downloader/",
    "VK Media Guide: Video, Audio & Access Limits",
    "VK media downloads",
    "VK video, music and photo resources have different formats and access rules. A page containing several resources cannot be represented by one generic download URL.",
    "VK extraction and account access are not connected in this build. There is no profile, album or music-library collection workflow.",
    "Do not enter VK credentials into this service. A private resource or a file needing an authorized session is outside the supported public-media workflow.",
  ],
  [
    "/reddit-video-downloader/",
    "Reddit Video Guide: Picture and Sound Tracks",
    "Reddit video downloads",
    "Some hosted video delivery separates picture from sound. Downloading a video-only track can therefore produce a playable picture with no audio.",
    "This build has no Reddit post extractor or Reddit-specific track merger. Its YouTube audio/video pairing does not imply Reddit support.",
    "Check whether an allowed source provides a complete file. A Reddit post can link to another website rather than a Reddit-hosted video; that external source needs its own verified integration.",
  ],
  [
    "/pinterest-video-downloader/",
    "Pinterest Video Guide: Pins, Images & Boards",
    "Pinterest video downloads",
    "A Pin may be a still image, an outbound link or a video. A board is a collection rather than one downloadable video file.",
    "Pinterest Pin extraction, board collection and photo downloads are not connected here. Submitting a board URL does not select a video.",
    "Use an owner-provided download or export option when available and permitted. Do not infer video quality or file availability from the thumbnail of a Pin.",
  ],
  [
    "/threads-downloader/",
    "Threads Media Guide: Posts and Video Links",
    "Threads video downloads",
    "A Threads post can contain text, images or video. Its social post address is not itself an MP4 file address.",
    "This project does not currently resolve Threads posts into media downloads. Its Instagram integration handles individual Instagram video URLs, not all services sharing a parent company.",
    "Treat public visibility and reuse permission as separate questions. Multi-item posts and signed-in account browsing require capabilities that are not provided here.",
  ],
  [
    "/instagram-stories-downloader/",
    "Instagram Stories: Download Availability & Limits",
    "Instagram Stories",
    "Stories have a different lifecycle and access pattern from Reels or permanent video posts. A Reel downloader should not be described as a Story downloader.",
    "Story extraction is not implemented here. This service does not ask for an Instagram account or retrieve private and expired Stories.",
    "For content you control, use an available owner export or saving workflow. For supported public Reels, use the dedicated Reel page instead.",
  ],
  [
    "/instagram-viewer/",
    "Instagram Viewer Guide: Profiles vs Video Posts",
    "Instagram profile viewing",
    "Viewing a profile, browsing its grid and saving one video are different tasks. A post link does not provide permission to enumerate private account content.",
    "This build is not an Instagram profile viewer. It supports only an accessible public video in a single post or Reel.",
    "Use the Instagram post or Reel URL on its matching video page. Do not submit passwords, profile exports or session cookies to this application.",
  ],
  [
    "/tiktok-to-mp3/",
    "TikTok Audio Guide: MP3 Availability",
    "TikTok audio and MP3",
    "An MP4 can contain audio, but renaming it to .mp3 does not convert that audio. A sound page and a video page also identify different resources.",
    "TikTok-to-MP3 conversion is not implemented here. The TikTok video workflow provides an available MP4; the actual MP3 conversion in this build is for public YouTube audio.",
    "Choose the tool for the source you actually have. A YouTube MP3 workflow is not a claim that any TikTok sound library or licensed recording can be downloaded.",
  ],
];
for (const [path, title, topic, a, b, c] of unavailable)
  add(
    path,
    title,
    topic[0].toUpperCase() + topic.slice(1) + " — availability",
    `Understand ${topic}, the supported URL distinctions and current limits. This local build does not provide extraction for this resource.`,
    a,
    [
      s("Current support", b),
      s("Choose an appropriate source workflow", c),
      s(
        "Supported alternatives",
        "The working tools cover public YouTube video and audio, single Instagram videos, TikTok video, and published YouTube caption tracks. Choose one only when it matches the source and output you need.",
      ),
    ],
    [],
    [P.home, P.how, P.faq],
    false,
  );
add(
  "/instagram-viewer/",
  "Instagram Video Viewer",
  "Instagram Video Viewer",
  "Paste a public Instagram Reel or video post link. Wait for the player and press play. Profile browsing and private posts are unavailable.",
  "Paste a public Instagram Reel or video post link. Wait for the player and press play. Profile browsing and private posts are unavailable.",
  [
    s(
      "Before you start",
      "Use only videos you have permission to save. If the post requires a login, use the original app.",
    ),
    s(
      "If a link expires",
      "Copy the original post URL again. If the video has been removed, ask its owner for a copy.",
    ),
  ],
  [],
  [P.home, P.how],
  false,
);
add(
  "/instagram-stories-downloader/",
  "Instagram Story Video Downloader",
  "Instagram Story Video Downloader",
  "Paste one active public video Story URL with its numeric ID. Expired Stories, photos and Stories requiring login cannot be retrieved.",
  "Paste one active public video Story URL with its numeric ID. Expired Stories, photos and Stories requiring login cannot be retrieved.",
  [
    s(
      "Before you start",
      "Use only videos you have permission to save. If the post requires a login, use the original app.",
    ),
    s(
      "If a link expires",
      "Copy the original post URL again. If the video has been removed, ask its owner for a copy.",
    ),
  ],
  [],
  [P.home, P.how],
  false,
);
add(
  "/threads-downloader/",
  "Threads Video Downloader",
  "Threads Video Downloader",
  "Paste a public threads.com or threads.net post link. Only posts publishing a direct video file in their public preview can be downloaded.",
  "Paste a public threads.com or threads.net post link. Only posts publishing a direct video file in their public preview can be downloaded.",
  [
    s(
      "Before you start",
      "Use only videos you have permission to save. If the post requires a login, use the original app.",
    ),
    s(
      "If a link expires",
      "Copy the original post URL again. If the video has been removed, ask its owner for a copy.",
    ),
  ],
  [],
  [P.home, P.how],
  false,
);
add(
  "/reddit-video-downloader/",
  "Reddit Video Downloader",
  "Reddit Video Downloader",
  "Use a single public Reddit video post or a direct v.redd.it MP4 link. A direct video track may be silent. Posts that require sign-in cannot be processed.",
  "Use a single public Reddit video post or a direct v.redd.it MP4 link. A direct video track may be silent. Posts that require sign-in cannot be processed.",
  [
    s(
      "Before you start",
      "Use only videos you have permission to save. If the post requires a login, use the original app.",
    ),
    s(
      "If a link expires",
      "Copy the original post URL again. If the video has been removed, ask its owner for a copy.",
    ),
  ],
  [],
  [P.home, P.how],
  false,
);
const conversions = [
  [
    "/mp4-converter/",
    "Video to MP4 Guide: Container and Codec",
    "Convert video to MP4",
    "MP4 describes a container, while H.264, HEVC and AAC describe codecs inside a file. Moving compatible streams to a new container is remuxing; changing the encoding is transcoding.",
    "Before converting, identify the video codec, audio codec and player you need. A .mp4 extension alone does not guarantee that a phone or browser can decode the contents.",
  ],
  [
    "/mp4-to-mp3/",
    "MP4 to MP3 Guide: Extract Audio Correctly",
    "MP4 to MP3 conversion",
    "MP4 can contain both video and audio. MP3 is an audio format, so conversion discards the picture and encodes the audio rather than changing only the filename.",
    "Keep an original copy and check the audio language before conversion. A larger output bitrate cannot restore information already lost from a compressed source. Public YouTube audio has its own working MP3 page here.",
  ],
  [
    "/mov-to-mp4/",
    "MOV to MP4 Guide: Remux or Re-encode?",
    "MOV to MP4 conversion",
    "MOV and MP4 containers can hold related codec families. Whether a lossless container change works depends on the actual tracks, not just the extensions.",
    "An iPhone recording may use a codec your intended player does not support. Check whether you need a container change or video re-encoding, and verify audio, orientation and duration after processing.",
  ],
  [
    "/mp4-to-gif/",
    "MP4 to GIF Guide: Size, Frames and No Audio",
    "MP4 to GIF conversion",
    "GIF represents animation frames rather than a normal video/audio container. An animated GIF has no audio track and can be much larger than a short compressed video.",
    "Choose a short time range, practical dimensions and frame rate before conversion. Keep MP4 when sound, longer playback or efficient file size matters. This page does not offer a local upload or conversion control.",
  ],
  [
    "/mkv-to-mp4/",
    "MKV to MP4 Guide: Keep Compatible Tracks",
    "MKV to MP4 conversion",
    "An MKV can hold several audio and subtitle tracks. MP4 does not support every MKV track type, so a container change can require choosing or converting individual tracks.",
    "Check the required audio language and subtitles before processing. A successful file opening is not proof that every track survived; compare duration and the specific tracks you wanted.",
  ],
  [
    "/webm-to-mp4/",
    "WebM to MP4 Guide: Codec Compatibility",
    "WebM to MP4 conversion",
    "WebM often uses codecs such as VP9 or AV1 with Opus audio. Whether an MP4 player supports those combinations depends on the device and software.",
    "Choose a compatible encoding only when necessary, because transcoding can introduce quality loss. Increasing the output resolution does not create source detail. Always test the finished video and its sound.",
  ],
];
for (const [path, title, heading, intro, detail] of conversions)
  add(
    path,
    title,
    heading + " — format guide",
    `Learn ${heading.toLowerCase()}, codec compatibility and output checks. General file uploads and conversion are not implemented in this application.`,
    intro,
    [
      s("Make the right conversion decision", detail),
      s(
        "Availability in this application",
        "There is no general file-upload converter on this page. The implemented processing is limited to compatible YouTube video/audio merging and YouTube audio-to-MP3 conversion. Your files are not uploaded by visiting this guide.",
      ),
    ],
    [],
    [P.mp3, P.mp4, P.how],
    false,
  );
add(
  P.how,
  "How to Download Videos, MP3 & YouTube Captions",
  "How to Download Videos and Captions",
  "Choose the right tool for public video, original-language MP3 audio, subtitles or transcripts. Follow practical steps and troubleshoot expired downloads.",
  "Start with the output you need: picture and sound, audio only, timed captions or readable text. Each uses a different file workflow.",
  [
    s(
      "Before you paste a link",
      "Use a complete HTTPS link identifying one public video. A profile, collection or playlist is not a substitute. Copy the original video-page URL rather than an expiring internal media link.",
    ),
    {
      heading: "Choose your result",
      table: [
        ["Goal", "Tool", "File"],
        ["Watch a public video offline", "Supported video downloader", "MP4"],
        ["Listen to original-language YouTube audio", "YouTube to MP3", "MP3"],
        ["Load timed caption cues", "YouTube subtitles", "SRT or VTT"],
        ["Read and copy published captions", "YouTube transcript", "TXT"],
      ],
    },
    s(
      "Review, download and check",
      "Check the title and duration before downloading. For MP3, check the language label. For a caption file, check the caption language and whether the track is automatic. When a browser saves the file, open it and confirm the content rather than judging success from its filename.",
    ),
    s(
      "Fix a problem at the right stage",
      "A source error before a result appears is different from a transfer interrupted after you select a file. Submit the original URL again for an expired job; use a smaller offered video quality for the size limit. Neither action authorizes private or protected content.",
    ),
    s(
      "How this application is checked",
      "The project records actual file signatures, browser decoding, audio/video dimensions and caption timing in local test reports. The visible guides describe tested capabilities and limits. A past successful sample does not mean every source URL will remain available. Content reviewed on " +
        REVIEWED +
        ".",
    ),
  ],
  [
    q(
      "Where should I start when I only need spoken words?",
      "Use the transcript page if the video has a public caption track. MP3 is for an audio file, not searchable text.",
    ),
  ],
  [P.youtube, P.mp3, P.tiktok, P.instagram, P.subtitles, P.transcript],
);
add(
  P.faq,
  "Download Help: Formats, Audio Language & Link Errors",
  "Video Downloader Help and FAQ",
  "Find answers about MP4 quality, original MP3 audio, missing subtitles, expired links, mobile file locations and source access errors.",
  "Use these checks to distinguish an unavailable source from a format, language or browser download problem.",
  [
    s(
      "Check the source before the output",
      "Confirm that a public video URL opens and identifies one video. Your signed-in app can have access that an anonymous server does not. Private content, verification challenges and removed posts remain unsupported.",
    ),
    s(
      "Check the chosen output",
      "Choose MP4 for video or MP3 for audio. SRT and VTT contain timed captions. TXT provides readable lines with optional start times.",
    ),
  ],
  [
    q(
      "Why does my download link expire?",
      "Jobs expire after five minutes and belong to the browser session that created them. Submit the original video URL again for a fresh job.",
    ),
    q(
      "Why is an MP3 in the wrong language?",
      "Some videos carry alternate dubs. The current selector prioritizes the source original-language marker and shows the chosen language when available. Check that label before saving.",
    ),
    q(
      "Why is 300p missing?",
      "The source does not offer a 300p setting. The list can offer the best compatible resolution below 360p when higher resolutions are unavailable.",
    ),
    q(
      "Why can a public video still fail?",
      "The source can restrict automated or anonymous access, change a media URL, remove the video or require verification. Public viewing is not a guarantee of a downloadable file.",
    ),
    q(
      "Where did my phone save the file?",
      "Check the browser download list and file manager. Moving it to Photos or Gallery can require a separate device action.",
    ),
    q(
      "Does this require an account or extension?",
      "No account or extension is required for the supported web workflow. This independent build does not distribute a helper installer.",
    ),
  ],
  [P.how, P.youtube, P.mp3, P.subtitles, P.transcript],
);
add(
  P.install,
  "SaveVideos Helper for Chrome | Setup and Privacy",
  "SaveVideos Helper for Chrome",
  "Open YouTube videos in SaveVideos from your Chrome toolbar. Install the optional desktop extension, choose a tool and review how local processing works.",
  "Send the current video to the MP4, MP3, subtitles or transcript tool. Choose the website or a SaveVideos server running on your computer.",
  [
    s("Install on desktop Chrome", "Download the ZIP below the introduction and extract it into a permanent folder. Open chrome://extensions, enable Developer mode, choose Load unpacked and select the folder containing manifest.json. Pin SaveVideos Helper from the Extensions menu. This is a manual release outside the Chrome Web Store."),
    s("Open a video", "Open a YouTube video or Short, click the green toolbar icon and choose a tool. You can also paste a link or pick up the link already entered on SaveVideos. Review the destination, then start the request on the page. Only save content you have permission to use."),
    s("Choose where to process", "Website mode uses the same public server as this site. YouTube can still require verification. Local mode requires a separate SaveVideos installation with its media tools. On Windows, run Start-SaveVideos.cmd in the project folder and keep it running. The extension alone does not install a server or guarantee access to a video."),
    s("Permissions and privacy", "When you open the popup, it reads the current tab URL and, on SaveVideos, the video field. Only the video ID is passed to the selected tool. Local mode requests access to 127.0.0.1 to check the local service on port 3000. No browsing history, cookies or passwords are requested. Remove the extension at chrome://extensions."),
  ],
  [],
  [P.home, P.how, P.faq],
);
add(
  "/android-downloader/",
  "Android Downloader Guide: No APK Distributed",
  "Android Browser Downloads — No APK Required",
  "Use the supported web downloader on Android. This project has no APK download; learn how to save and find files through your browser.",
  "This page does not distribute an Android package. Use the web interface from an Android browser for the supported public-video workflow.",
  [
    s(
      "No package to install",
      "An APK is an installable application package, not a video file. This independent web build does not publish one or ask you to enable installation from unknown sources.",
    ),
    s(
      "Find browser downloads",
      "After saving MP4 or MP3, check the browser download list or device file manager. A gallery application and a download folder are different locations.",
    ),
  ],
  [],
  [P.home, "/youtube-downloader-android/", P.how],
);
add(
  P.privacy,
  "Privacy Policy: Links, Cookies & Temporary Files",
  "Privacy Policy",
  "Understand how this independent downloader processes URLs, session cookies, source requests and temporary video or audio files.",
  "This page explains how SaveVideos handles submitted links, uploaded files and the temporary results you request.",
  [
    s(
      "Your browser and source hosts",
      "Submitting a video link contacts its configured source from the server. YouTube thumbnail images can load from i.ytimg.com in your browser without a referrer. This application does not include advertising or analytics scripts.",
    ),
    s(
      "Practical data controls",
      "Do not submit passwords, personal session cookies or links you do not want processed by a source. Clear the session cookie to remove its browser association; active download jobs expire automatically.",
    ),
  ],
  [],
  [P.terms, P.faq, P.how],
);
add(
  P.terms,
  "Terms of Use: Public Media and Source Availability",
  "Terms of Use",
  "Read the permitted-use and availability terms for this independent downloader, including public-source access and responsibility for media permissions.",
  "Use the service only for media you own or are permitted to save. A working download link does not grant permission to republish its contents.",
  [
    s(
      "Use the actual supported tools",
      "Source access, formats and quality depend on the public media provider. Unsupported profiles, account access and private resources are not enabled by accepting these terms.",
    ),
    s(
      "Keep an appropriate copy",
      "Media URLs and jobs can expire. Check a saved file before relying on it, and keep any permission records you need for its intended use.",
    ),
  ],
  [],
  [P.privacy, P.faq],
);
add(
  "/eula/",
  "SaveVideos Web Application Use Agreement",
  "Web Application Use Agreement",
  "Review the scope of this independent web build. The optional SaveVideos Helper is separate from any third-party extension or mobile installer.",
  "This page concerns evaluation of the independent web build. It is not the software licence for a SaveFrom.net extension or mobile app.",
  [
    s(
      "Web application scope",
      "The available functionality runs through this project server and browser interface. It does not install a reference-service product or grant a licence to another company assets.",
    ),
    s(
      "Reference assets and publication",
      "Some visual reference assets were used during reconstruction. Public distribution requires checking their licences or replacing them with assets you can use. No verified asset licence is implied by a navigation link.",
    ),
  ],
  [],
  [P.terms, P.privacy],
  false,
);
add(
  "/contact/",
  "Report a Download Problem: Details to Include",
  "Report a Download Problem",
  "Learn what to include in a useful download error report: page, source, chosen format, language and exact error, without private tokens.",
  "No support mailbox or remote feedback submission service is configured in this build. Use your own project reporting channel.",
  [
    s(
      "A useful reproduction",
      "Record the page, source hostname, chosen format, expected audio language, exact error and browser version. Distinguish a failure before the format list appears from a failure during file preparation.",
    ),
    s(
      "Remove private information",
      "Do not share account cookies, passwords, signed media query strings or private post links. An expired internal file URL is usually less useful than the public video-page address.",
    ),
  ],
  [],
  [P.faq, P.how],
  false,
);
add(
  "/api-guide/",
  "Local Media API: Resolve, Formats and Download Jobs",
  "Local Media API Guide",
  "Understand the local same-origin media API, operation types, session-bound format downloads, errors and five-minute job expiry.",
  "This API belongs to the local web application. It is not a public SaveFrom API, and no remote access key or commercial API service is issued.",
  [
    s(
      "Resolve then download",
      "POST /api/resolve accepts a JSON object with a URL and operation: video, subtitles or transcript. The response describes a session-bound job and available format identifiers. Download a chosen format through /api/download/{id}?format={formatId} using the same browser session.",
    ),
    s(
      "Origin, expiry and safe handling",
      "The API enforces same-origin access and browser job ownership. Jobs expire after five minutes. Do not publish upstream signed media links or assume a job can be transferred to another user.",
    ),
    s(
      "Error contracts",
      "A missing or expired job returns an error instead of a file. Busy preparation, invalid input and unavailable sources are separate failure cases. Clients should inspect response status and type before treating a body as media.",
    ),
  ],
  [],
  [P.how, P.privacy, P.faq],
  false,
);
add(
  "/webmasters/",
  "Webmaster Information: Local Integration Limits",
  "Information for Webmasters",
  "Review integration limits for this local downloader. No partner programme, advertising widget, public remote API or revenue-sharing scheme is configured.",
  "This local project has no partnership programme or third-party embedded download widget.",
  [
    s(
      "Integrate against the real interface",
      "The documented API is same-origin and session-bound. It is not an unauthenticated proxy to embed across unrelated domains. Review the local API page before planning an integration.",
    ),
    s(
      "Prepare a public deployment separately",
      "A public hostname, operator identity, asset licences, infrastructure limits and real monitoring are deployment decisions. Search metadata alone does not establish an operating partner service.",
    ),
  ],
  [],
  ["/api-guide/", P.privacy, P.how],
  false,
);
add(
  "/advertising/",
  "Advertising Information: No Ads in This Build",
  "Advertising Information",
  "This independent downloader has no configured advertising inventory, campaign submission service or verified audience statistics.",
  "No advertising placements or campaign submission system are configured in this application.",
  [
    s(
      "No invented audience figures",
      "The project does not publish verified traffic, conversion, revenue or audience-demographic claims. Search-volume estimates are keyword research, not the website visitor count.",
    ),
    s(
      "User workflow",
      "Supported downloads do not require clicking an advertisement or installing an advertiser extension. This page does not accept payment or campaign orders.",
    ),
  ],
  [],
  [P.privacy, "/webmasters/"],
  false,
);
pages
  .get(P.privacy)
  .sections.push(
    s(
      "Anonymous session cookie",
      "An HttpOnly, SameSite=Strict session cookie associates a download job with the browser that created it. Its maximum age is one hour. It is used for the download workflow, not an advertising profile. Secure is added when the configured public origin uses HTTPS.",
    ),
    s(
      "Download jobs and temporary media",
      "Job metadata is held in server memory for approximately five minutes, then pruned. Direct media, Instagram and combined YouTube streams are relayed. TikTok files use a private temporary cache. YouTube high-quality merging and MP3 conversion use private temporary input and output files, deleted after transfer. Abandoned media processing files older than ten minutes are cleaned while the server is running. Restarting clears in-memory jobs; it does not guarantee immediate deletion of an interrupted temporary file.",
    ),
    s(
      "Accounts, analytics and operator setup",
      "This build does not ask for account passwords or personal source cookies. No analytics or advertising scripts are included. Source websites have their own practices, and an operator adding logging or other services must update this information to match that deployment.",
    ),
  );
pages
  .get(P.terms)
  .sections.push(
    s(
      "Independent service and availability",
      "SaveVideos operates independently of the media platforms. Access and download links can change without notice. Use only media you have permission to save. The web tools require no installer.",
    ),
  );
for (const [tool, profile] of Object.entries(conversionProfiles)) {
  const page = pages.get(profile.path);
  page.title =
    tool === "mp4"
      ? "Video to MP4 Converter Online"
      : profile.name + " Converter: Upload and Download";
  page.heading = tool === "mp4" ? "Video to MP4 Converter" : profile.name + " Converter";
  page.description = `Convert ${profile.accept.map((x) => x.toUpperCase()).join(", ")} video to ${profile.extension.toUpperCase()} and save each result separately. Select up to five files with a combined size of 100 MiB.`;
  page.eligible = true;
  page.intro = `Choose a video file from your device and convert it to ${profile.extension.toUpperCase()}. The server processes the uploaded file and returns a downloadable result; renaming a file extension is not used as conversion.`;
  page.sections = page.sections.filter(
    (s) => s.heading !== "Availability in this application",
  );
  page.sections.push(
    s(
      "Convert and download",
      "Choose up to five files totaling 100 MiB. Keep the page open while each file converts. Save the results individually before leaving the page. If one conversion fails, check its message and save the other completed files.",
      "Temporary input files are removed after conversion. Output files are deleted when their download job expires, and abandoned files are cleaned while the server runs. " +
        (tool === "mp4-to-gif"
          ? "GIF has no sound. Set a start time and a duration between 1 and 30 seconds."
          : "Check the resulting media in your player before replacing the original."),
    ),
  );
}
for (const [path, name, intro, sections] of [
  [
    "/vk-video-downloader/",
    "VK Video Downloader",
    "Download an accessible public VK or VK Video clip as MP4. Paste a single video link and choose an available source quality.",
    [
      s(
        "Supported VK links",
        "Use a vk.com/videoOWNER_ID_VIDEO_ID or vkvideo.ru/videoOWNER_ID_VIDEO_ID link. The result lists source-provided MP4 choices from 300p upward when available.",
      ),
      s(
        "Video scope",
        "This tool downloads individual public videos. It does not enumerate music libraries, photo albums, playlists or private accounts. Source restrictions and the 100 MiB file limit can prevent a download.",
      ),
    ],
  ],
  [
    "/dailymotion-video-downloader/",
    "Dailymotion Video Downloader",
    "Download a public Dailymotion video as MP4. Paste one video link, select an available source quality and save the prepared file.",
    [
      s(
        "Download workflow",
        "Copy a dailymotion.com/video/ or dai.ly/ video link. The tool reads available public formats, downloads the video segments and prepares an MP4 before sending it to your browser.",
      ),
      s(
        "Quality and access",
        "Available resolutions belong to the source. Video choices start at 300p when offered; a video available only below that threshold has no matching quality. The file limit is 100 MiB. Removed, protected, private and region-restricted videos may be unavailable.",
      ),
    ],
  ],
  [
    "/vimeo-video-downloader/",
    "Vimeo Video Downloader",
    "Download an accessible public Vimeo video as MP4. Paste its video or public player URL and choose an available source quality.",
    [
      s(
        "Public video links",
        "Use a single numeric Vimeo video URL or a public player.vimeo.com/video/ link. Source formats can be complete MP4 files or separate picture and audio tracks. Segmented tracks are prepared before download.",
      ),
      s(
        "Availability and limits",
        "Owner privacy settings, sign-in requirements, DRM and unavailable videos can prevent a download. The tool does not remove these restrictions. Video qualities below 300p are excluded; the file size limit is 100 MiB.",
      ),
    ],
  ],
  [
    "/facebook-video-downloader/",
    "Facebook Video Downloader",
    "Save an accessible public Facebook video as MP4. Paste a video, Reel or watch link and review the returned file before downloading.",
    [
      s(
        "One public video",
        "Use a Facebook video URL, a numeric Reel URL or a watch link with a video ID. Public visibility does not guarantee access from every network. Private groups, account content and live streams are outside this tool.",
      ),
      s(
        "Available formats",
        "The result lists only actual accessible MP4 streams. Some Facebook responses do not identify a resolution, so the file is labeled Original rather than assigning an invented quality. Sign-in requirements are not bypassed.",
      ),
    ],
  ],
  [
    "/pinterest-video-downloader/",
    "Pinterest Video Downloader",
    "Paste a public video Pin URL to download its available MP4. Review its title and duration before saving the file.",
    [
      s(
        "Download one video Pin",
        "Copy the full pinterest.com/pin/ address. Paste it above, select Download, then save the returned MP4. Image Pins, boards and private Pins are not video downloads.",
      ),
      s(
        "Files and access",
        "The source determines available resolution. A Pin linking to another website may not host a downloadable video. Files are relayed from allowed Pinterest media hosts; unavailable or protected content cannot be retrieved.",
      ),
    ],
  ],
  [
    "/tiktok-to-mp3/",
    "TikTok to MP3 Converter",
    "Convert the audio from one public TikTok video into a real MP3 file. Paste the complete video link, wait for conversion, then download the audio.",
    [
      s(
        "Convert TikTok video audio",
        "Copy the full tiktok.com/@creator/video/ address. Submit it above. The server reads the public video and converts its existing audio track to MP3. It does not translate or replace the soundtrack.",
      ),
      s(
        "Temporary files",
        "Video and MP3 processing use private temporary server storage. Download jobs expire after five minutes. A muted video has no usable soundtrack; sound-library pages and private posts are not supported.",
      ),
    ],
  ],
]) {
  Object.assign(pages.get(path), {
    title: name,
    heading: name,
    description: intro,
    intro,
    sections,
    faq: [],
    eligible: true,
  });
}
add("/tools/", "Video Downloaders, Audio & File Converters", "All tools",
  "Find the right SaveVideos tool for a public video link, MP3 audio, a subtitle file, a readable transcript or a video on your device.",
  "Choose a platform for a public link, or use a file converter for a recording already saved on your device.",
  [s("Start with a link", "Copy the address of one post. Choose the platform, paste the address and check the title and duration before saving the file."),
   s("Start with a file", "Choose a converter by input and output format. MP4 to MP3 extracts sound. MP4 to GIF creates a silent clip. Keep the original until you have checked the result.")],
  [], [P.how, "/browser-guide/", P.faq]);
add("/browser-guide/", "Where to Find Downloaded Videos on Your Device", "Find your downloaded videos",
  "Locate an MP4, MP3 or subtitle file in Chrome, Edge, Safari or Firefox on your phone or computer and troubleshoot interrupted downloads.",
  "Start with the download list in the browser you used to save the file. Look for the video title or the file extension.",
  [s("Chrome, Edge and Firefox on a computer", "Open Downloads from the browser menu. On Windows, Ctrl+J opens the list. Use the folder icon beside a completed item to see where the browser saved it."),
   s("Safari on iPhone or iPad", "Open Files and select Browse. Check Downloads under iCloud Drive and On My iPhone or On My iPad. A downloaded MP4 can appear in Files before you save it to Photos."),
   s("Android phones", "Open Downloads from the browser menu or the Downloads folder in your file manager. If there are several copies, check the newest file first."),
   s("If the file is missing", "Check whether the browser lists a failed transfer. Keep the page open while a file is being prepared. If the link has expired, submit the original public video address again.")],
  [], ["/tools/", P.install, P.faq]);
pages.get("/tiktok-to-mp3/").related = [P.ttmp4, P.tiktok, "/mp4-to-mp3/"];
export function getSeoPage(path) {
  return pages.get(path);
}
export const seoPages = pages;
