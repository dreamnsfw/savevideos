import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createDownloadTicket,
  readDownloadTicket,
} from "../server/download-ticket.js";

const owner = "a".repeat(64);

test("download tickets are short-lived, session-bound, and hide source URLs", () => {
  const now = Date.now();
  const ticket = createDownloadTicket({
    owner,
    expires: now + 60_000,
    maxBytes: 200_000_000,
    format: {
      id: "youtube-720",
      extension: "mp4",
      url: "https://media.example/video?secret=signature",
      localFile: "C:/private/cache.mp4",
    },
    inputUrl: "https://www.tiktok.com/@creator/video/1234567890123456789",
    page: "/16Em/download-from-tiktok",
  });

  assert.ok(!ticket.includes("media.example"));
  assert.ok(!ticket.includes("private/cache"));
  assert.deepEqual(readDownloadTicket(ticket, owner, now), {
    owner,
    expires: now + 60_000,
    maxBytes: 200_000_000,
    format: {
      id: "youtube-720",
      extension: "mp4",
      url: "https://media.example/video?secret=signature",
    },
    inputUrl: "https://www.tiktok.com/@creator/video/1234567890123456789",
    page: "/16Em/download-from-tiktok",
  });
  assert.equal(readDownloadTicket(ticket, "b".repeat(64), now), null);
  assert.equal(readDownloadTicket(ticket, owner, now + 60_001), null);
  assert.equal(readDownloadTicket(ticket + "x", owner, now), null);
});
