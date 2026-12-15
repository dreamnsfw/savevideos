import { chromium } from "playwright";
import fs from "node:fs/promises";
const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
try {
  const context = await browser.newContext({
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const page = await context.newPage();
  await page.goto("http://127.0.0.1:3000/113-youtube-transcript.html");
  const original = await fs.readFile(
    "audit/downloads/captions-user.txt",
    "utf8",
  );
  const result = await page.evaluate(async (text) => {
    await navigator.clipboard.writeText(text);
    const read = await navigator.clipboard.readText();
    return {
      originalLength: text.length,
      clipboardLength: read.length,
      equal: text === read,
      normalized: text.replace(/\r\n/g, "\n") === read.replace(/\r\n/g, "\n"),
      originalEnd: JSON.stringify(text.slice(-20)),
      clipboardEnd: JSON.stringify(read.slice(-20)),
    };
  }, original);
  console.log(JSON.stringify(result));
} finally {
  await browser.close();
}
