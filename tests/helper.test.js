import { test } from "node:test";
import assert from "node:assert/strict";
import { videoId, destination, paths } from "../helper/links.js";
import { routes } from "../server/views.js";
test("Helper forwards only the video ID to registered tool paths", () => {
  for (const [tool, path] of paths) {
    assert.ok(routes.has(path));
    for (const raw of [
      "https://youtu.be/tjfhjNqRjzE?si=abc",
      "https://m.youtube.com/shorts/tjfhjNqRjzE",
      "https://www.youtube.com/watch?v=tjfhjNqRjzE&list=123",
    ]) {
      assert.equal(
        destination(raw, tool, "web"),
        "https://www.savevideos.us" + path + "#youtube=tjfhjNqRjzE",
      );
      assert.equal(
        destination(raw, tool, "local"),
        "http://127.0.0.1:3000" + path + "#youtube=tjfhjNqRjzE",
      );
    }
  }
});
test("Helper rejects unrelated tabs, credentials and arbitrary servers", () => {
  for (const raw of [
    "https://youtube.com.example/watch?v=tjfhjNqRjzE",
    "https://a@youtube.com/watch?v=tjfhjNqRjzE",
    "https://youtu.be/short",
    "file:///abc",
  ])
    assert.equal(videoId(raw), null);
  assert.equal(
    destination("https://youtu.be/tjfhjNqRjzE", "video", "remote"),
    null,
  );
});
