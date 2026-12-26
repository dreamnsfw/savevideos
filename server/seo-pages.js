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
export const guideImages = {
  [P.home]: ["how-to", "quality", 282, 203, "The format menu offers MP4 video or MP3 audio.", "Choose a format beside Download. Options vary by video."],
  [P.youtube]: ["Which MP4 quality should you choose?", "quality", 282, 203, "MP4 at 720p selected above 360p and MP3.", "In this example, 360p is the smaller video option."],
  [P.mp4]: ["Match resolution to your use", "quality", 282, 203, "MP4 quality menu with 720p and 360p options.", "Choose an MP4 row to keep the picture and sound."],
  [P.mp3]: ["Why the original language matters", "audio", 300, 59, "MP3 with English selected next to Download.", "Check the language beside MP3 before saving the audio."],
  [P.subtitles]: ["how-to", "subtitles", 402, 291, "Original English captions with SRT selected and VTT and TXT available.", "Choose the language first, then select a file format."],
  [P.transcript]: ["Read and quote the text accurately", "transcript", 402, 194, "Include timestamps checked above Download TXT and Copy transcript.", "Keep timestamps to find a quote in the recording."],
  [P.shorts]: ["Use the Short itself", "short", 776, 67, "A YouTube Shorts URL in the video field.", "Look for /shorts/ followed by the clip ID."],
  [P.reels]: ["Copy the Reel URL", "reel", 776, 67, "An Instagram Reel link in the download form.", "The part after /reel/ identifies the individual post."],
  [P.tiktok]: ["How to expand a short TikTok link", "tiktok", 776, 67, "A full TikTok URL with a creator name and numeric video ID.", "A full link includes both the creator handle and the video number."],
  ["/mp4-to-gif/"]: ["What to check before converting", "gif", 402, 90, "Start set to 12 seconds and duration set to 3 seconds.", "This clip starts at 0:12 and ends at 0:15."],
  ["/mp4-to-mp3/"]: ["How to save each converted file", "convert", 402, 148, "One file selected above Convert to MP3 and Clear selection.", "Use Clear selection to replace the file before conversion."],
};
export const REVIEWED = "2026-12-26";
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
  "Online Video Downloader for MP4, MP3 and Captions",
  "Online Video Downloader",
  "Download public videos from YouTube, Instagram, TikTok and Facebook. Choose MP4 for video, MP3 for audio or a YouTube transcript for text.",
  "Paste a public video link to see the available formats. Choose MP4 to watch offline or MP3 to listen on your phone.",
  [
    s(
      "Choose a format for your video",
      "For a YouTube lecture, MP4 keeps the slides and narration together. If you only need a quote, open the transcript and keep the timestamps.",
      "For a Reel or TikTok clip, copy the link from the individual post. To convert a recording already on your device, open the file converters under Tools.",
    ),
    {
      heading: "What each file option gives you",
      table: [
        ["Option", "What you save", "What to check"],
        [
          "MP4 video",
          "Video with an audio track",
          "Choose a resolution that preserves the details you need.",
        ],
        [
          "MP3 audio",
          "Sound from a YouTube or TikTok video",
          "Check the language on multilingual YouTube videos.",
        ],
        [
          "SRT or VTT",
          "Published captions with timing",
          "Choose an available language and check automatic-caption accuracy.",
        ],
        [
          "TXT transcript",
          "Caption text with optional timestamps",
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
      "Choose 1080p when you need to read small text on screen. If the source offers only a lower resolution, the list shows the best compatible option.",
      "Check the language beside MP3 on videos with several audio tracks. SaveVideos prefers the original track when the source identifies it.",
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
      "No. Check Tools for supported platforms. A direct file link also needs to come from a supported HTTPS host.",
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
  "YouTube Video Downloader for MP4 and MP3",
  "YouTube Video Downloader",
  "Download a YouTube video or Short from its public link. Compare available MP4 resolutions or choose MP3 and check the audio language before saving.",
  "Paste a YouTube watch link, a Shorts URL or a youtu.be link. Check the title and duration before you pick a format.",
  [
    {
      heading: "Download a YouTube video in three steps",
      steps: [
        "Copy a public youtube.com/watch, youtube.com/shorts or youtu.be video link.",
        "Paste it above and wait for the available formats. Confirm that the title matches your video.",
        "Select an MP4 quality, then Download. Keep the page open while a higher quality is prepared.",
      ],
      id: "how-to",
    },
    s(
      "Which MP4 quality should you choose?",
      "Choose 360p for a smaller file when available. For screen recordings, try 720p or 1080p so you can read the text. Older videos may only offer a lower resolution.",
      "YouTube often sends video and sound separately. Leave the tab open while SaveVideos combines the tracks into one MP4.",
    ),
    s(
      "YouTube may play a dub based on your language settings. SaveVideos prefers the track YouTube marks as original. Check the language label before you download.",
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
  "YouTube to MP3 Converter with Original Audio",
  "YouTube to MP3 Converter",
  "Convert YouTube to MP3 and check the audio language before downloading. SaveVideos favors the original track when YouTube identifies it.",
  "For a video with several languages, check the MP3 label before saving. The original recording may differ from the dub you heard on YouTube.",
  [
    {
      heading: "How to save YouTube audio as MP3",
      steps: [
        "Paste one public YouTube video or Short URL.",
        "Review the video title and the MP3 language label. The original-language track is preferred.",
        "Choose Download and wait for conversion to finish. Save the resulting .mp3 file.",
      ],
      id: "how-to",
    },
    s(
      "Why the original language matters",
      "A video can have an Arabic recording and an English dub. Check the language next to MP3, even if the title appears in English.",
      "When YouTube identifies the original track, SaveVideos prefers it. If the language is missing, listen to the first few seconds before keeping the file.",
    ),
    s(
      "What happens to the audio quality?",
      "SaveVideos converts the available audio track to MP3. The sound depends on the recording. A larger file cannot restore speech that the microphone missed.",
    ),
    s(
      "MP3 or a text transcript?",
      "Choose MP3 to hear the speaker’s voice. For searchable notes, use a transcript. To display words in sync with playback, choose subtitles.",
    ),
    s(
      "Why an MP3 conversion can fail",
      "If the link expired, paste the original address again. If YouTube requires verification or offers no accessible audio track, conversion cannot start.",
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
  "YouTube Subtitle Downloader for SRT, VTT and TXT",
  "YouTube Subtitle Downloader",
  "Download YouTube subtitles in an available language. Choose SRT for a video player, WebVTT for the web or TXT for a plain text copy.",
  "Choose a caption language first. Then pick SRT or VTT to keep the timing, or TXT to read the words on their own.",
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
          "Players and editors that accept SubRip files.",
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
  "YouTube Transcript Download with Optional Timestamps",
  "YouTube Transcript Downloader",
  "Read and copy a YouTube transcript or download it as TXT. Include timestamps to find a quote in the video, or turn them off for clean notes.",
  "Paste a video link to read its published captions. Keep timestamps for interviews or remove them before copying a passage into your notes.",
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
      "Where the transcript comes from",
      "The transcript uses captions that the creator or YouTube has already published. Automatic captions can miss names, dates and technical terms.",
    ),
    s(
      "Read and quote the text accurately",
      "Turn on timestamps to find a passage in the video before quoting it. Check the wording against the recording because captions may omit punctuation or speaker labels.",
      "Keep the video link and caption language with your notes. For precise start and end times, choose SRT or VTT.",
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
  "TikTok Video Downloader for Public Videos",
  "TikTok Video Downloader",
  "Download a TikTok video from a full post link. See how to expand a short share link and find the saved MP4 on your phone or computer.",
  "Open the TikTok post in a browser and copy the full address. Look for the creator’s name followed by /video/ and a number.",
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
      "How to expand a short TikTok link",
      "Open a short share link in your browser first. Copy the full address once the video loads. It should include /@creator/video/ followed by a number.",
    ),
    s(
      "Saving on iPhone, Android, Windows or Mac",
      "On a phone, open the browser’s download list. To move a video to Photos or Gallery, use the file’s Share menu when available.",
      "You can save a TikTok clip directly from your browser without installing an app.",
    ),
    s(
      "Does the MP4 include a watermark?",
      "Check the saved video. A logo embedded in the picture stays visible. The MP4 label describes the file format and says nothing about resolution.",
    ),
    s(
      "TikTok errors, processing and privacy",
      "A public post can still require verification. Large files can also exceed the processing limit. Check that the original post still plays before trying again.",
      "If your link expires, submit the full TikTok address again. SaveVideos uses temporary storage while it prepares the file.",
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
  "Instagram Video Downloader for Posts and Reels",
  "Instagram Video Downloader",
  "Download an Instagram video from a public post or Reel. Copy the link to one video, check its cover and save the available MP4 to your device.",
  "Copy the link from the post that contains the video. A profile link opens a collection and leaves the video choice unclear.",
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
      "No. Use the Instagram video tool directly in your browser.",
    ),
  ],
  [P.reels, P.tiktok, P.how, P.faq],
);
// Distinct search intent: these guides share an underlying tool, not identical copy.
add(
  P.mp4,
  "YouTube to MP4 Converter with Video Quality Options",
  "YouTube to MP4 Converter",
  "Save a YouTube video as MP4 with sound. Compare available resolutions, choose a smaller file for mobile or select a higher quality for fine detail.",
  "For a lecture with small print, choose the highest available resolution that fits your device. For a talking head, a smaller file may be enough.",
  [
    s(
      "Match resolution to your use",
      "Read a line of text in the saved video. If the letters blur, check for a higher resolution. Older uploads may only have a small frame size.",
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
  "YouTube Shorts Downloader for MP4 and MP3",
  "YouTube Shorts Downloader",
  "Download a YouTube Short as an MP4 video or save its audio as MP3. Copy the individual Shorts link and check the clip before saving.",
  "Use Share on the Short you want to keep. If the feed advances, check that the cover and title still match your clip.",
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
  "Instagram Reels Downloader for MP4 Video",
  "Instagram Reels Downloader",
  "Download Instagram Reels as MP4 files from public links. Check the Reel cover, save the video and find it in your phone’s Downloads folder.",
  "Open the Reel in full screen before copying its link. Check the cover to tell similar clips from the same creator apart.",
  [
    s(
      "Copy the Reel URL",
      "Open the particular Reel and copy its instagram.com/reel/ link. Keep the post identifier intact. A URL to a profile grid is not a batch download request, and a photo carousel cannot be treated as one MP4.",
    ),
    s(
      "What the saved Reel contains",
      "A Reel saves as an MP4. Text and logos embedded in the footage stay visible. The caption below the post and the comments stay on Instagram.",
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
  "TikTok to MP4 Converter for Video with Sound",
  "TikTok to MP4 Converter",
  "Save a public TikTok as an MP4 with its available soundtrack. Check portrait playback and learn what to do if your downloaded clip is silent.",
  "Choose MP4 to keep the video and its available sound together. A vertical clip keeps its original shape when you play it.",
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
        "Select Download and open the saved file to check playback.",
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
  "ssYouTube Link Guide for MP4 and MP3 Downloads",
  "How to Use a YouTube Link Without Editing It",
  "Looking for an ssYouTube shortcut? See how to use a regular YouTube watch link, Shorts URL or youtu.be address to choose MP4 or MP3.",
  "Copy the link directly from YouTube’s Share menu. You can paste it here without adding letters to the domain.",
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
      "Paste the original video link into the downloader. You can use the website without installing a browser extension.",
    ),
  ],
  [],
  [P.youtube, P.mp3, P.how],
);
add(
  "/youtube-downloader-iphone/",
  "How to Download YouTube Videos on iPhone",
  "Download YouTube Videos on iPhone",
  "Save a public YouTube video in Safari, find the MP4 in Files and move it to Photos when your iPhone offers the Save Video option.",
  "Start in Safari with a link to one public video. Once the download finishes, open Files to find the MP4.",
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
  "How to Download YouTube Videos on Android",
  "Download YouTube Videos on Android",
  "Use your Android browser to save a public YouTube video or its MP3 audio. Find the file in Downloads and check playback before moving it.",
  "Copy the video link from the YouTube app. Paste it into your browser here and choose MP4 for video or MP3 for audio.",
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
      "How to save space on Android",
      "Choose a smaller MP4 when storage is tight. If you only need the conversation, select MP3 to leave out the picture.",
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
  "Instagram Video Viewer for Public Reels and Posts",
  "Instagram Video Viewer",
  "Paste a public Instagram Reel or video post link. Wait for the player and press play. Profile browsing and private posts are unavailable.",
  "Open one public video in the player. Press Play to watch the clip and use the speaker control to check its sound.",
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
  "Copy the link while the video Story is active. Each item in a sequence has its own address, so select the right frame first.",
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
  "Open the Threads post with the video you want. A quoted post may link back to a separate original video.",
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
  "Start with the Reddit post if you need sound. A direct v.redd.it address can point to a video track that contains no audio.",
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
    "For a recording that plays on one device but fails on another, try MP4. The converter uses H.264 video and AAC audio when sound is present. Check playback on the device you plan to use.",
  ],
  [
    "/mp4-to-mp3/",
    "MP4 to MP3 Guide: Extract Audio Correctly",
    "MP4 to MP3 conversion",
    "MP4 can contain both video and audio. MP3 is an audio format, so conversion discards the picture and encodes the audio rather than changing only the filename.",
    "The converter reads the first audio track. If your MP4 has several languages, check which one plays first. A silent screen recording cannot produce spoken audio.",
  ],
  [
    "/mov-to-mp4/",
    "MOV to MP4 Guide: Remux or Re-encode?",
    "MOV to MP4 conversion",
    "MOV and MP4 containers can hold related codec families. Whether a lossless container change works depends on the actual tracks, not just the extensions.",
    "For a portrait clip from an iPhone, check the orientation after conversion. Play the first and last few seconds to confirm that the sound stays in sync.",
  ],
  [
    "/mp4-to-gif/",
    "MP4 to GIF Guide: Size, Frames and No Audio",
    "MP4 to GIF conversion",
    "GIF represents animation frames rather than a normal video/audio container. An animated GIF has no audio track and can be much larger than a short compressed video.",
    "For a three-second loop starting at 12 seconds, enter 12 as the start and 3 as the duration. Choose a cut where the last frame leads back to the first. GIFs have no sound.",
  ],
  [
    "/mkv-to-mp4/",
    "MKV to MP4 Guide: Keep Compatible Tracks",
    "MKV to MP4 conversion",
    "An MKV can hold several audio and subtitle tracks. MP4 does not support every MKV track type, so a container change can require choosing or converting individual tracks.",
    "The MP4 keeps the first video stream and the first available audio track. Keep your MKV if you need another language, embedded subtitles or additional audio tracks.",
  ],
  [
    "/webm-to-mp4/",
    "WebM to MP4 Guide: Codec Compatibility",
    "WebM to MP4 conversion",
    "WebM often uses codecs such as VP9 or AV1 with Opus audio. Whether an MP4 player supports those combinations depends on the device and software.",
    "For a browser recording, play the MP4 in the app where you plan to share it. Check small text and microphone audio. Conversion cannot recover sound missing from the WebM.",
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
      s("What to check before converting", detail),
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
  "How to Download Videos, Audio and Captions",
  "How to Download Videos and Captions",
  "Follow the steps to save a public video, extract audio or download captions. Learn when to refresh a link and how to check a finished download.",
  "Start with the file you need. Choose MP4 for a video, MP3 for sound, SRT for subtitles or TXT for notes.",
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
      "Where to find the saved file",
      "Open Downloads in the browser you used. Select the file to play it, or open its folder to move it. Guide reviewed on " +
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
  "Video Download FAQ and Troubleshooting",
  "Video Download FAQ",
  "Fix expired download links, missing audio, unavailable quality options and caption errors. Find out where your browser saved the file.",
  "Did the error appear before you saw any formats, or after you chose a file? That tells you which step to check first.",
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
      "Why are some resolutions missing?",
      "Each video has its own set of available sizes. If no higher quality works, YouTube may offer a smaller version, such as 240p.",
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
      "No. The website works in your browser. The optional Chrome helper sends a video link from your current tab.",
    ),
  ],
  [P.how, P.youtube, P.mp3, P.subtitles, P.transcript],
);
add(
  P.install,
  "SaveVideos Helper for Chrome",
  "SaveVideos Helper for Chrome",
  "Install SaveVideos Helper in desktop Chrome. Send the current YouTube link to a video, audio or caption tool and review extension permissions.",
  "Open a YouTube video in Chrome and use the toolbar to send its link to the MP4, MP3, subtitle or transcript tool.",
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
  "Video Downloader for Android Browsers",
  "Video Downloader for Android",
  "Save a public video on Android without installing an APK. Open the finished MP4 from your browser and locate it in your file manager.",
  "Use your Android browser to download a video. If it does not appear in Gallery, check Downloads in the file manager.",
  [
    s(
      "No package to install",
      "Open the video in your browser and copy the link to one post. Paste it into the matching downloader and select an available format.",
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
  "SaveVideos Privacy Policy for Downloads and Uploads",
  "Privacy Policy",
  "Learn how SaveVideos handles video links, uploaded files, temporary downloads and browser sessions, and what happens when a download expires.",
  "This policy explains how SaveVideos handles the links you submit and the files you upload for conversion.",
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
  "SaveVideos Terms of Use for Media Downloads",
  "Terms of Use",
  "Read the SaveVideos terms for downloading public media, converting files and using captions. Review permissions and limits on source access.",
  "Use SaveVideos only for media you own or have permission to save. Check the terms of the source platform before downloading.",
  [
    s(
      "Access to public media",
      "Source access, formats and quality depend on the public media provider. Unsupported profiles, account access and private resources are not enabled by accepting these terms.",
    ),
    s(
      "Saving files and permissions",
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
  "This agreement covers the SaveVideos web tools. Separate terms may apply to software you install or media you download.",
  [
    s(
      "Web application scope",
      "You can use the website in your browser. Using a tool does not grant rights to third-party videos, audio or artwork.",
    ),
    s(
      "Rights to downloaded material",
      "Check the license for each file before publishing it. Contact the rights holder if you need permission to share or adapt the material.",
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
  "Record the error when it appears. This page explains which details to keep and which private information to leave out.",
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
  "The SaveVideos website uses this interface for requests from the same site. Download links belong to the browser session that created them.",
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
  "SaveVideos Integration Information for Webmasters",
  "Information for Webmasters",
  "Review SaveVideos integration options, browser session requirements and the limits on embedding download links on another website.",
  "Link to a public tool page so visitors can start their own download in a new browser session.",
  [
    s(
      "Which links can I share?",
      "Copy the address of the tool from your browser. A temporary download link expires and belongs to the browser that requested it.",
    ),
    s(
      "Embedding SaveVideos",
      "SaveVideos does not offer a third-party download widget or partner API. Use the public tool directory to choose a destination.",
    ),
  ],
  [],
  ["/api-guide/", P.privacy, P.how],
  false,
);
add(
  "/advertising/",
  "Advertising on SaveVideos",
  "Advertising Information",
  "This independent downloader has no configured advertising inventory, campaign submission service or verified audience statistics.",
  "SaveVideos does not currently accept advertising orders or campaign submissions through this website.",
  [
    s(
      "Audience data",
      "SaveVideos does not publish verified traffic figures or audience demographics.",
    ),
    s(
      "Download access",
      "You can use the available download tools without clicking an advertisement or installing an extension.",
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
      ? "MP4 Converter for MOV, MKV and WebM Videos"
      : profile.name + " Converter Online";
  page.heading = tool === "mp4" ? "Video to MP4 Converter" : profile.name + " Converter";
  page.description = `Convert ${profile.accept.map((x) => x.toUpperCase()).join(", ")} to ${profile.extension.toUpperCase()} online. Choose up to five files totaling 100 MiB and download each result separately.`;
  page.eligible = true;
  page.intro = `Select a file from your device (${profile.accept.map((x) => x.toUpperCase()).join(", ")}). Keep this tab open until the ${profile.extension.toUpperCase()} file is ready to download.`;
  page.sections = page.sections.filter(
    (s) => s.heading !== "Availability in this application",
  );
  page.sections.push(
    s(
      "How to save each converted file",
      "Select up to five files with a combined size of 100 MiB. Start the conversion and download each finished file. If one fails, you can still save the others.",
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
    "Download a public VK video as MP4 from a VK or VK Video link. Choose an available resolution and save one clip at a time.",
    [
      s(
        "Supported VK links",
        "Use a vk.com/videoOWNER_ID_VIDEO_ID or vkvideo.ru/videoOWNER_ID_VIDEO_ID link. The result lists source-provided MP4 choices from 300p upward when available.",
      ),
      s(
        "Why a VK link may fail",
        "If the address opens an album, select one clip and copy its own link. Private videos and files over 100 MiB cannot be saved here.",
      ),
    ],
  ],
  [
    "/dailymotion-video-downloader/",
    "Dailymotion Video Downloader",
    "Download Dailymotion videos as MP4 from a full video URL or a dai.ly link. Choose a resolution and save the finished file.",
    [
      s(
        "How to use a dai.ly link",
        "Paste the short link or the full Dailymotion video address. Choose a quality and keep the tab open while SaveVideos joins the video segments.",
      ),
      s(
        "Quality and access",
        "The source must offer a compatible quality of at least 300p. If the file exceeds 100 MiB, choose a smaller version when available.",
      ),
    ],
  ],
  [
    "/vimeo-video-downloader/",
    "Vimeo Video Downloader",
    "Download a public Vimeo video as MP4. Use a video page or player link, check the available quality and save a copy with the owner’s permission.",
    [
      s(
        "Which Vimeo address should I copy?",
        "Use the numeric address on vimeo.com or a player.vimeo.com/video/ link. If the video appears in an article, open the Vimeo player before copying the link.",
      ),
      s(
        "Availability and limits",
        "A video that plays on an approved website may require permission elsewhere. Ask the owner for a copy if access is restricted. Files must fit within 100 MiB.",
      ),
    ],
  ],
  [
    "/facebook-video-downloader/",
    "Facebook Video Downloader",
    "Download Facebook videos and Reels as MP4. Paste a public Reel, Watch or video link and check the cover before saving it to your phone.",
    [
      s(
        "How to copy a Facebook Reel link",
        "Open the Reel itself and choose Share, then Copy link. If the address opens a feed, open the video and copy its individual address.",
      ),
      s(
        "Why does the result only show MP4?",
        "Facebook sometimes supplies a single file without a resolution label. In that case, select Download to save it. A private group post may require sign-in.",
      ),
    ],
  ],
  [
    "/pinterest-video-downloader/",
    "Pinterest Video Downloader",
    "Download a Pinterest video Pin as MP4. Copy the individual Pin link and check whether Pinterest hosts the video or links to another site.",
    [
      s(
        "Download one video Pin",
        "Copy the full pinterest.com/pin/ address. Paste it above, select Download, then save the returned MP4. Image Pins, boards and private Pins are not video downloads.",
      ),
      s(
        "Why a Pin opens another website",
        "Some Pins display a still image that links to a video elsewhere. Open the original post and use the matching video tool if the platform is supported.",
      ),
    ],
  ],
  [
    "/tiktok-to-mp3/",
    "TikTok to MP3 Converter",
    "Convert TikTok to MP3 using a public video link. Save the sound as it plays in the clip, including speech, music and background audio.",
    [
      s(
        "Can I save just the song?",
        "The MP3 contains the full mix you hear in the post. If someone speaks over a song, both sounds stay in the file.",
      ),
      s(
        "Which TikTok link works?",
        "Use the full video address with the creator’s name and video number. A sound page lists several posts. Open the exact clip you want first.",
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
add("/tools/", "Video Downloaders, Converters and Caption Tools", "All tools",
  "Browse video downloaders by platform, extract MP3 audio, save YouTube subtitles or convert MOV, MKV and WebM recordings to MP4.",
  "Start with a public link to download a video or captions. If you already have the file, choose a converter by its extension.",
  [s("Start with a link", "Copy the address of one post. Choose the platform, paste the address and check the title and duration before saving the file."),
   s("Start with a file", "Choose a converter by input and output format. MP4 to MP3 extracts sound. MP4 to GIF creates a silent clip. Keep the original until you have checked the result.")],
  [], [P.how, "/browser-guide/", P.faq]);
add("/browser-guide/", "Where Are My Downloads on iPhone, Android or PC?", "Find your downloaded videos",
  "Find downloaded videos, MP3 files and subtitles in your browser or file manager. Check Safari, Chrome, Edge or Firefox for interrupted transfers.",
  "Open the download history in the browser you used. Look for the latest item with the video title or the file extension.",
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
