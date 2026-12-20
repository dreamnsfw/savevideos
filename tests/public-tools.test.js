import { test } from "node:test";
import assert from "node:assert/strict";
import { canonicalProviderUrl } from "../server/providers.js";
import { publicVideo } from "../server/public-post.js";
import { canonicalInstagramUrl } from "../server/instagram.js";
import { pageOperation } from "../server/capabilities.js";
test("single public media URLs only", () => {
  for (const path of [
    "/13TA/reddit-video-downloader",
    "/22-threads-downloader-7rb.html",
    "/20-download-instagram-stories-3cK.html",
    "/26-instagram-viewer-7ZD.html",
  ])
    assert.equal(pageOperation(path), "video");
  for (const u of [
    "https://www.threads.com/@name/post/AbC_123",
    "https://www.facebook.com/share/v/123456/",
    "https://fb.watch/abcd12/",
    "https://v.redd.it/abc123/DASH_720.mp4",
  ])
    assert.equal(canonicalProviderUrl(u), u);
  for (const u of [
    "https://www.threads.net/@name",
    "https://fb.watch/",
    "https://v.redd.it/foo/comments/123",
    "https://threads.com.example.org/@name/post/AbC_123",
  ])
    assert.throws(() => canonicalProviderUrl(u));
  assert.equal(
    canonicalInstagramUrl(
      "https://instagram.com/stories/creator/123456789/?utm=test",
    ),
    "https://www.instagram.com/stories/creator/123456789/",
  );
  for (const path of [
    "stories/name/",
    "stories/highlights/12345678/",
    "stories/creator/no/",
  ])
    assert.throws(() => canonicalInstagramUrl("https://instagram.com/" + path));
});
test("public previews must point to approved HTTPS video hosts", () => {
  const parse = (url) =>
    publicVideo('<meta content="' + url + '" property="og:video:secure_url">', [
      "fbcdn.net",
    ]);
  assert.equal(
    parse("https://a.fbcdn.net/file.mp4?a=1&amp;b=2"),
    "https://a.fbcdn.net/file.mp4?a=1&b=2",
  );
  for (const u of [
    "https://fbcdn.net.invalid/video",
    "http://a.fbcdn.net/test",
    "https://a.fbcdn.net/list.m3u8",
  ])
    assert.equal(parse(u), undefined);
});
test("direct provider MP4 links retain query parameters and enforce hosts",()=>{
  for(const host of ["cdn.example.fbcdn.net","video.vimeocdn.com"]){
    const file="https://"+host+"/clip.mp4?expires=123";
    assert.equal(canonicalProviderUrl(file),file);
    assert.throws(()=>canonicalProviderUrl(file.replace("https:","http:")));
    assert.throws(()=>canonicalProviderUrl(file.replace(host,host+".invalid")));
  }
});
