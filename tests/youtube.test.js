import { test } from "node:test";
import assert from "node:assert/strict";
import {
  selectAdaptiveFormats,
  selectYouTubeQualities,
  youtubeHlsFallback,
  selectYouTubeAudio,
  youtubeThumbnail,
  canonicalYouTubeUrl,
  selectYouTubeFormats,
} from "../server/youtube.js";
test("offers the best lower resolution if no resolution meets the preferred floor", () => {
  assert.deepEqual(selectYouTubeQualities([{ height: 144 }, { height: 240 }]), [
    { height: 240 },
  ]);
  assert.deepEqual(selectYouTubeQualities([{ height: 240 }, { height: 360 }]), [
    { height: 360 },
  ]);
  assert.deepEqual(selectYouTubeQualities([{ height: null }]), []);
});
test("HLS fallback preserves the exact quality and original audio language on allowed source hosts", () => {
  const audio = { url: "https://a.googlevideo.com/audio", language: "ar" };
  const video = {
    url: "https://manifest.googlevideo.com/video",
    protocol: "m3u8_native",
    ext: "mp4",
    format_id: "232",
    height: 720,
    vcodec: "avc1.test",
    acodec: "none",
  };
  const hlsAudio = {
    url: "https://manifest.googlevideo.com/audio",
    protocol: "m3u8_native",
    ext: "mp4",
    format_id: "234",
    vcodec: "none",
    language: "ar",
  };
  const selected = {
    merge: true,
    height: 720,
    audioUrl: audio.url,
    videoBytes: 1000,
    audioBytes: 100,
  };
  const info = { formats: [audio, video, hlsAudio] };
  const fallback = youtubeHlsFallback(
    info,
    selected,
    "https://youtu.be/BaW_jenozKc",
    10000,
  );
  assert.deepEqual(fallback.segmented.ids, ["232", "234"]);
  assert.equal(fallback.height, 720);
  assert.equal(
    fallback.segmented.canonical,
    "https://www.youtube.com/watch?v=BaW_jenozKc",
  );
  for (const changed of [
    { ...video, height: 480 },
    { ...video, has_drm: true },
    { ...video, url: "https://evil.test/manifest" },
  ])
    assert.equal(
      youtubeHlsFallback(
        { formats: [audio, changed, hlsAudio] },
        selected,
        "https://youtu.be/BaW_jenozKc",
        10000,
      ),
      null,
    );
  assert.equal(
    youtubeHlsFallback(
      { formats: [audio, video, { ...hlsAudio, language: "en" }] },
      selected,
      "https://youtu.be/BaW_jenozKc",
      10000,
    ),
    null,
  );
});
test("adaptive qualities pair only bounded public AVC streams with M4A audio", () => {
  const audio = {
    url: "https://a.googlevideo.com/audio",
    protocol: "https",
    ext: "m4a",
    vcodec: "none",
    acodec: "mp4a.40.2",
    filesize: 1000,
  };
  const video = {
    url: "https://b.googlevideo.com/video",
    protocol: "https",
    ext: "mp4",
    vcodec: "avc1.640028",
    acodec: "none",
    height: 1080,
    filesize: 4000,
  };
  const formats = selectAdaptiveFormats(
    {
      formats: [
        audio,
        video,
        { ...video, height: 720 },
        { ...video, height: 480, has_drm: true },
        { ...video, height: 240, url: "https://evil.example/video" },
      ],
    },
    10000,
  );
  assert.deepEqual(
    formats.map((f) => f.height),
    [1080, 720],
  );
  assert.ok(
    formats.every(
      (f) => f.merge && f.audioUrl === audio.url && f.size === null,
    ),
  );
  assert.equal(
    selectAdaptiveFormats({ formats: [audio, video] }, 4500).length,
    0,
  );
  assert.equal(selectAdaptiveFormats({ formats: [video] }, 10000).length, 0);
  assert.equal(
    youtubeThumbnail("https://youtu.be/BaW_jenozKc"),
    "https://i.ytimg.com/vi/BaW_jenozKc/hqdefault.jpg",
  );
});
import { validateMediaUrl } from "../server/security.js";
test("longer HD videos remain available under the YouTube cap without ignoring a smaller configured limit", () => {
  const audio = {
    url: "https://a.googlevideo.com/audio",
    protocol: "https",
    ext: "m4a",
    vcodec: "none",
    acodec: "mp4a.40.2",
    filesize: 17110010,
  };
  const base = {
    url: "https://b.googlevideo.com/video",
    protocol: "https",
    ext: "mp4",
    vcodec: "avc1.64001F",
    acodec: "none",
  };
  const info = {
    formats: [
      audio,
      { ...base, height: 720, filesize: 142500799 },
      { ...base, height: 1080, filesize: 284007502 },
    ],
  };
  assert.equal(selectAdaptiveFormats(info, 100 * 1024 * 1024).length, 0);
  const formats = selectAdaptiveFormats(info, 512 * 1024 * 1024);
  assert.deepEqual(
    formats.map((f) => f.height),
    [1080, 720],
  );
  assert.equal(formats[1].videoBytes + formats[1].audioBytes, 159610809);
});
test("original language wins over a larger dubbed or default English stream for MP3 and merged video", () => {
  const audio = {
    protocol: "https",
    ext: "m4a",
    vcodec: "none",
    acodec: "mp4a.40.2",
    abr: 129,
  };
  const original = {
    ...audio,
    url: "https://a.googlevideo.com/arabic",
    language: "ar",
    language_preference: 10,
    format_note: "Arabic original, medium",
    filesize: 8000,
  };
  const dub = {
    ...audio,
    url: "https://a.googlevideo.com/english",
    language: "en-US",
    language_preference: 5,
    format_note: "English (default)",
    filesize: 9000,
  };
  const video = {
    protocol: "https",
    ext: "mp4",
    vcodec: "avc1.640028",
    acodec: "none",
    height: 1080,
    url: "https://a.googlevideo.com/video",
    filesize: 20000,
  };
  const info = {
    language: "ar",
    formats: [
      dub,
      { ...original, format_note: "Arabic original, medium, DRC" },
      original,
      video,
    ],
  };
  assert.equal(selectYouTubeAudio(info, 100000), original);
  assert.equal(selectAdaptiveFormats(info, 100000)[0].audioUrl, original.url);
  const englishOriginal = {
    ...dub,
    language_preference: 10,
    format_note: "English original",
  };
  assert.equal(
    selectYouTubeAudio(
      {
        language: "en-US",
        formats: [
          {
            ...original,
            language_preference: 5,
            format_note: "Arabic (default)",
          },
          englishOriginal,
        ],
      },
      100000,
    ),
    englishOriginal,
  );
});
test("canonicalizes only single HTTPS YouTube videos", () => {
  assert.equal(
    canonicalYouTubeUrl("https://youtu.be/aqz-KE-bpKQ?list=ignored"),
    "https://www.youtube.com/watch?v=aqz-KE-bpKQ",
  );
  assert.equal(
    canonicalYouTubeUrl("https://www.youtube.com/shorts/aqz-KE-bpKQ"),
    "https://www.youtube.com/watch?v=aqz-KE-bpKQ",
  );
  for (const url of [
    "file:///aqz-KE-bpKQ",
    "https://www.youtube.com.evil.example/watch?v=aqz-KE-bpKQ",
    "https://www.youtube.com/playlist?list=abc",
    "https://user:pass@youtube.com/watch?v=aqz-KE-bpKQ",
  ])
    assert.throws(() => canonicalYouTubeUrl(url));
});
test("keeps only bounded combined MP4 on actual CDN domains", () => {
  const base = {
    protocol: "https",
    ext: "mp4",
    vcodec: "avc1",
    acodec: "aac",
    height: 360,
    url: "https://rr.example.googlevideo.com/video",
    filesize: 100,
  };
  const formats = selectYouTubeFormats(
    {
      formats: [
        base,
        { ...base, height: 720, acodec: "none" },
        { ...base, height: 1080, url: "https://evil.example/video" },
        { ...base, height: 2160, filesize: 99999 },
        { ...base, protocol: "m3u8_native" },
      ],
    },
    1000,
  );
  assert.equal(formats.length, 1);
  assert.match(formats[0].label, /360p/);
  assert.deepEqual(formats[0].networkPolicy.allowedSuffixes, [
    "googlevideo.com",
  ]);
  assert.throws(() =>
    selectYouTubeFormats({ is_live: true, formats: [base] }, 1000),
  );
});
test("CDN suffixes are explicit and do not broaden direct media defaults", () => {
  assert.throws(() => validateMediaUrl("https://rr.googlevideo.com/file"));
  assert.equal(
    validateMediaUrl("https://rr.googlevideo.com/file", [], ["googlevideo.com"])
      .hostname,
    "rr.googlevideo.com",
  );
  assert.throws(() =>
    validateMediaUrl(
      "https://googlevideo.com.evil.example/file",
      [],
      ["googlevideo.com"],
    ),
  );
  assert.throws(() =>
    validateMediaUrl(
      "https://notgooglevideo.com/file",
      [],
      ["googlevideo.com"],
    ),
  );
});
