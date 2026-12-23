import { videoId, paths, web, local, destination } from "./links.js";
const form = document.querySelector("form"),
  input = document.querySelector("#url"),
  target = document.querySelector("#target"),
  error = document.querySelector("#error");
function hint() {
  document.querySelector("#hint").textContent =
    target.value === "local"
      ? "Start SaveVideos on this computer first. Chrome may ask for local access to check the server on port 3000."
      : "The website handles the request. YouTube may require verification. Review the link before starting.";
  error.textContent = "";
}
target.onchange = hint;
hint();
form.onsubmit = async (event) => {
  event.preventDefault();
  const url = destination(input.value, form.elements.tool.value, target.value);
  if (!url) {
    error.textContent = "Enter a single YouTube video or Shorts link.";
    return;
  }
  if (target.value === "local") {
    try {
      if (
        !(await chrome.permissions.request({ origins: ["http://127.0.0.1/*"] }))
      ) {
        error.textContent =
          "Allow local access to check your SaveVideos server.";
        return;
      }
      const r = await fetch(local + "/api/health", {
        redirect: "error",
        credentials: "omit",
        signal: AbortSignal.timeout(3000),
      });
      if (
        !r.ok ||
        !(await r.json()).adapters.includes("youtube-public-combined-mp4")
      )
        throw Error();
    } catch {
      error.textContent =
        "Local YouTube processing is unavailable. Run Start-SaveVideos.cmd from your installed project and try again.";
      return;
    }
  }
  await chrome.tabs.create({ url });
  window.close();
};
async function detect() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.url) return;
  const u = new URL(tab.url);
  let id = videoId(tab.url);
  if ([web, "https://savevideos.us", local].includes(u.origin)) {
    const [field] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => document.querySelector("#video-url")?.value,
    });
    id = videoId(field?.result);
    if (!input.value) {
      for (const [tool, path] of paths)
        if (u.pathname === path) form.elements.tool.value = tool;
      if (u.origin === local) target.value = "local";
      hint();
    }
  }
  if (id && !input.value) input.value = "https://www.youtube.com/watch?v=" + id;
}
detect().catch(() => {});
