process.env.TEST_PLATFORM = "TikTok";
process.env.TEST_RESULT_PREFIX = "tiktok";
process.env.TEST_MEDIA_URL =
  "https://www.tiktok.com/@islam_baraa11/video/7689546577026829589";
await import("./instagram-e2e.mjs");
