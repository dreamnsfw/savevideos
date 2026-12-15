import { test } from "node:test";
import assert from "node:assert/strict";
import { renderPage, routes } from "../server/views.js";
import { pageOperation } from "../server/capabilities.js";
import { captionFormats, renderCaptions } from "../server/captions.js";
test("every catalog page has one heading and only the correct operation", () => {
  for (const p of ["/", ...routes.keys()]) {
    const html = renderPage(p, {
      youtubeEnabled: true,
      instagramEnabled: true,
      tiktokEnabled: true,
    });
    assert.equal((html.match(/<h1 /g) || []).length, 1, p);
    const op = pageOperation(p);
    assert.equal(
      html.includes('id="download-form"'),
      ["video", "subtitles", "transcript"].includes(op),
      p,
    );
    if (["video", "subtitles", "transcript"].includes(op))
      assert.ok(html.includes(`data-operation="${op}"`), p);
  }
});
test("caption formats bind only published JSON3 tracks on timedtext HTTPS endpoints", () => {
  const data = {
    subtitles: {
      en: [
        { ext: "json3", url: "https://www.youtube.com/api/timedtext?v=abc" },
      ],
      bad: [{ ext: "json3", url: "https://evil.example/api/timedtext" }],
    },
    automatic_captions: {
      ar: [
        {
          ext: "json3",
          url: "https://www.youtube.com/api/timedtext?v=abc&lang=ar",
        },
      ],
    },
  };
  const formats = captionFormats(data);
  assert.equal(formats.length, 6);
  assert.equal(formats[3].language, "ar (auto-generated)");
  assert.deepEqual(
    captionFormats(data, true).map((f) => f.extension),
    ["txt", "txt"],
  );
});
test("caption conversion preserves multilingual text, timing and safe cue syntax", () => {
  const data = {
    events: [
      { tStartMs: 1250, dDurationMs: 2000, segs: [{ utf8: "مرحبا <world>" }] },
    ],
  };
  assert.equal(renderCaptions(data, "txt"), "مرحبا <world>\n");
  assert.match(
    renderCaptions(data, "srt"),
    /00:00:01,250 --> 00:00:03,250\nمرحبا &lt;world&gt;/,
  );
  assert.match(renderCaptions(data, "vtt"), /^WEBVTT\n\n1\n00:00:01\.250/);
  assert.throws(() => renderCaptions({ events: [] }, "srt"));
  assert.throws(() => renderCaptions(data, "html"));
});
