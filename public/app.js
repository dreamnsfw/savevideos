(() => {
  "use strict";
  const form = document.querySelector("#download-form");
  const input = document.querySelector("#video-url");
  const submit = document.querySelector("#submit-button");
  const clear = document.querySelector("#clear-button");
  const status = document.querySelector("#status");
  const result = document.querySelector("#result");
  const menu = document.querySelector("#menu-toggle");
  const nav = document.querySelector("#nav-top");
  let controller;
  let downloadController;
  let requestVersion = 0;
  function setMenu(expanded) {
    if (!menu) return;
    menu.setAttribute("aria-expanded", String(expanded));
    nav?.classList.toggle("is-open", expanded);
  }
  menu?.addEventListener("click", () =>
    setMenu(menu.getAttribute("aria-expanded") !== "true"),
  );
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav?.classList.contains("is-open")) {
      setMenu(false);
      menu.focus();
    }
  });
  for (const type of ["click", "focusin"])
    document.addEventListener(type, (event) => {
      if (!menu?.contains(event.target) && !nav?.contains(event.target))
        setMenu(false);
    });
  nav?.addEventListener("click", () => setMenu(false));
  matchMedia("(max-width: 940px)").addEventListener("change", () =>
    setMenu(false),
  );
  document.querySelector("#tutorial-button")?.addEventListener("click", () => {
    const section = document.querySelector("#how-to");
    if (!section) {
      location.assign("/how-to/");
      return;
    }
    section?.scrollIntoView({
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  });
  const search = document.querySelector("#tool-search");
  if (search) {
    const filter = () => {
      const words = search.value.trim().toLowerCase().split(/\s+/);
      let count = 0;
      for (const group of document.querySelectorAll(".tool-group")) {
        const title = group.querySelector("h3").textContent;
        for (const item of group.querySelectorAll("a")) {
          const name = (title + " " + item.textContent).toLowerCase();
          item.hidden = !words.every((word) => name.includes(word));
          if (!item.hidden) count++;
        }
        group.hidden = !group.querySelector("a:not([hidden])");
      }
      document.querySelector("#tool-count").textContent = count
        ? count + (count === 1 ? " tool" : " tools")
        : "No matches. Try a platform or file format.";
    };
    search.addEventListener("input", filter);
    filter();
  }
  if (!form || !input || !submit || !status || !result) return;

  const operation = form.dataset.operation || "video";
  const viewer = location.pathname.includes("instagram-viewer");
  let previewURL;
  function clearPreview() {
    if (previewURL) URL.revokeObjectURL(previewURL);
    previewURL = null;
    result.querySelector("video")?.remove();
  }
  if (viewer) {
    submit.textContent = "View video";
    input.placeholder = "Paste a public Instagram Reel or video post link";
  }
  const defaultLabel = submit.textContent;
  const setStatus = (message, state = "") => {
    status.replaceChildren();
    status.textContent = message;
    status.dataset.state = state;
  };
  function needsOriginalSite(error) {
    return ["SOURCE_VERIFICATION", "SOURCE_UNAVAILABLE"].includes(error?.code);
  }
  function showVerification(message, sourceUrl) {
    setStatus(message, "error");
    const upload = document.querySelector("#mp3-upload");
    if (upload) upload.open = true;
    const original = document.createElement("a");
    original.className = "retry-button";
    original.href = sourceUrl;
    original.target = "_blank";
    original.rel = "noopener noreferrer";
    original.textContent = "Open original video";
    status.append(" ", original);
    if (message.startsWith("YouTube")) {
      const guide = document.createElement("a");
      guide.href = "/browser-downloader/";
      guide.textContent = "Set up local processing with Helper";
      status.append(guide);
    }
  }
  const paste = document.querySelector("#paste-button");
  const updateClear = () => {
    if (clear) clear.hidden = !input.value;
    if (paste) paste.hidden = !!input.value || !navigator.clipboard?.readText;
  };
  paste?.addEventListener("click", async () => {
    try {
      const text = (await navigator.clipboard.readText()).trim();
      if (input.value) return;
      if (!text) throw new Error();
      input.value = text;
      input.dispatchEvent(new Event("input"));
    } catch {
      setStatus("Paste the video link directly into the field.", "error");
    }
    input.focus();
  });
  const switcher = document.querySelector(
    '.tool-switch:not([aria-label="More platforms"])',
  );
  if (switcher) {
    const key = "savevideos:format-switch";
    try {
      const saved = sessionStorage.getItem(key);
      sessionStorage.removeItem(key);
      const draft = JSON.parse(saved);
      if (draft?.path === location.pathname && draft.expires > Date.now())
        input.value = draft.url;
    } catch {}
    switcher.addEventListener("click", (event) => {
      const link = event.target.closest("a");
      if (
        !link ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      if (link.pathname === location.pathname) return event.preventDefault();
      try {
        const url = input.value.trim();
        if (url && url.length <= 4096)
          sessionStorage.setItem(
            key,
            JSON.stringify({
              url,
              path: link.pathname,
              expires: Date.now() + 30000,
            }),
          );
      } catch {}
    });
  }
  input.addEventListener("input", () => {
    updateClear();
    input.removeAttribute("aria-invalid");
    if (!result.hidden || submit.disabled || status.textContent) {
      requestVersion++;
      controller?.abort();
      downloadController?.abort();
      clearPreview();
      result.hidden = true;
      result.replaceChildren();
      setStatus("");
      submit.disabled = false;
      submit.textContent = defaultLabel;
      form.removeAttribute("aria-busy");
    }
  });
  // The extension sends only an ID and never triggers a request automatically.
  const handoff = /^#youtube=([\w-]{11})$/.exec(location.hash);
  if (
    handoff &&
    [
      "/youtube-video-downloader/",
      "/youtube-music-downloader/",
      "/youtube-subtitles/",
      "/youtube-transcript/",
    ].includes(location.pathname)
  ) {
    input.value = "https://www.youtube.com/watch?v=" + handoff[1];
    history.replaceState(null, "", location.pathname + location.search);
  }
  updateClear();
  document.querySelector("#sample-link")?.addEventListener("click", (event) => {
    event.preventDefault();
    input.value =
      "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4";
    input.dispatchEvent(new Event("input"));
    form.scrollIntoView({
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
      block: "center",
    });
    input.focus({ preventScroll: true });
  });
  clear?.addEventListener("click", () => {
    clearPreview();
    requestVersion++;
    controller?.abort();
    downloadController?.abort();
    input.value = "";
    result.hidden = true;
    result.replaceChildren();
    setStatus("");
    submit.disabled = false;
    submit.textContent = defaultLabel;
    form.removeAttribute("aria-busy");
    updateClear();
    input.focus();
  });
  const showResult = (data, sourceUrl) => {
    if (
      !data ||
      typeof data.id !== "string" ||
      !Array.isArray(data.formats) ||
      !data.formats.length
    )
      throw new Error(
        "No downloadable formats were returned. Try another supported link.",
      );
    const heading = document.createElement("h2");
    heading.textContent = data.title || "Your media is ready";
    heading.dir = "auto";
    result.replaceChildren(heading);
    if (
      typeof data.thumbnail === "string" &&
      (/^https:\/\/(?:[a-z0-9-]+\.)*(?:cdninstagram\.com|fbcdn\.net)\//i.test(
        data.thumbnail,
      ) ||
        /^https:\/\/s\d+\.dmcdn\.net\/v\/[\w-]+\/x\d+$/.test(data.thumbnail) ||
        /^https:\/\/i\.ytimg\.com\/vi\/[\w-]{11}\/hqdefault\.jpg$/.test(
          data.thumbnail,
        ) ||
        /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(data.thumbnail))
    ) {
      const image = document.createElement("img");
      image.className = "result-thumbnail";
      image.alt = `Video thumbnail: ${data.title || "Video"}`;
      image.referrerPolicy = "no-referrer";
      image.addEventListener("error", () => {
        if (image.src.endsWith("/hqdefault.jpg")) {
          image.src = image.src.replace("/hqdefault.jpg", "/mqdefault.jpg");
        } else image.remove();
      });
      image.src = data.thumbnail;
      result.prepend(image);
    }
    if (Number.isFinite(data.duration) && data.duration > 0) {
      const duration = document.createElement("p");
      const seconds = Math.round(data.duration);
      duration.className = "result-duration";
      duration.textContent = `Duration: ${seconds >= 3600 ? Math.floor(seconds / 3600) + ":" + String(Math.floor(seconds / 60) % 60).padStart(2, "0") : Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
      result.append(duration);
    }
    if (data.source) {
      const source = document.createElement("p");
      source.textContent = `Source: ${data.source}`;
      result.append(source);
    }
    const summary = document.createElement("div");
    summary.className = "media-summary";
    const info = document.createElement("div");
    info.className = "media-info";
    if (operation === "video") summary.classList.add("media-summary-compact");
    const cover = document.createElement("div");
    cover.className = "media-cover";
    const image = result.querySelector("img");
    if (image && operation === "video") cover.append(image);
    else if (image) summary.append(image);
    info.append(...result.children);
    if (operation === "video") summary.append(cover);
    summary.append(info);
    result.append(summary);
    const label = document.createElement("label");
    label.textContent =
      operation === "video" ? "Quality / format " : "Caption format ";
    label.htmlFor = "format-select";
    const select = document.createElement("select");
    select.id = "format-select";
    const formatText = (format) => {
      if (operation === "video" && format.extension === "mp4" && !format.height)
        return "MP4";
      if (operation === "video" && format.extension === "mp4" && format.height)
        return (format.label || `MP4 · ${format.height}p`)
          .split(" · ")
          .slice(0, 2)
          .join(" · ");
      if (operation === "video" && format.extension === "mp3")
        return (format.label || "MP3").replace(/^Audio · /, "");
      return format.label || format.extension?.toUpperCase() || "Original";
    };
    const singleFormat = document.createElement("span");
    singleFormat.className = "download-format";
    const qualityPicker = document.createElement("details");
    qualityPicker.className = "quality-picker";
    const qualityTrigger = document.createElement("summary");
    const qualityOptions = document.createElement("div");
    qualityOptions.className = "quality-options";
    qualityOptions.setAttribute("role", "radiogroup");
    qualityOptions.setAttribute("aria-label", "Quality and format");
    qualityPicker.append(qualityTrigger, qualityOptions);
    qualityPicker.addEventListener("focusout", (event) => {
      if (!qualityPicker.contains(event.relatedTarget))
        qualityPicker.open = false;
    });
    qualityPicker.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && qualityPicker.open) {
        event.preventDefault();
        qualityPicker.open = false;
        qualityTrigger.focus();
      }
    });
    qualityTrigger.addEventListener("click", (event) => {
      if (qualityTrigger.getAttribute("aria-disabled") === "true")
        event.preventDefault();
    });
    select.setAttribute("aria-label", "Quality and format");
    for (const format of data.formats) {
      const option = document.createElement("option");
      option.value = String(format.id);
      option.textContent = formatText(format);
      select.append(option);
    }
    const link = document.createElement("a");
    link.className = "download-link";
    link.textContent = "Download";
    const canPreview =
      operation === "video" &&
      !viewer &&
      data.formats.some((f) => f.extension === "mp4" && f.requiresProcessing);
    const addVideoPreview = () => {
      if (operation !== "video" || viewer || summary.querySelector("video"))
        return;
      const preview = data.formats.find(
        (f) => !f.requiresProcessing && f.extension === "mp4",
      );
      if (preview) {
        const player = document.createElement("video");
        player.controls = true;
        player.playsInline = true;
        player.preload = "metadata";
        player.className = "result-thumbnail";
        player.setAttribute(
          "aria-label",
          (data.source || "Media") + " video preview",
        );
        player.addEventListener("error", () => player.remove(), { once: true });
        player.src = `/api/download/${encodeURIComponent(preview.downloadId || data.id)}?format=${encodeURIComponent(preview.id)}#t=0.1`;
        cover.prepend(player);
      }
    };
    if (!image) addVideoPreview();
    else
      image.addEventListener("error", () => {
        if (!image.isConnected) addVideoPreview();
      });
    const timestamps = document.createElement("input");
    timestamps.type = "checkbox";
    const timing = document.createElement("label");
    timing.append(timestamps, " Include timestamps");
    const transcript = operation === "transcript";
    const actions = document.createElement("div");
    actions.className = "result-actions";
    const reader = document.createElement("section");
    reader.className = "reader";
    reader.hidden = true;
    const previewText = document.createElement("textarea");
    previewText.readOnly = true;
    previewText.dir = "auto";
    previewText.setAttribute("aria-label", "Transcript text");
    const readerHeading = document.createElement("h3");
    readerHeading.textContent = "Transcript";
    const copy = document.createElement("button");
    copy.type = "button";
    copy.textContent = "Copy transcript";
    copy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(previewText.value);
        setStatus("Transcript copied.", "success");
      } catch {
        previewText.focus();
        previewText.select();
        setStatus("Select and copy the transcript text.");
      }
    });
    reader.append(readerHeading, copy, previewText);
    const updateLink = () => {
      const selected = data.formats.find(
        (format) => format.id === select.value,
      );
      if (operation === "video") {
        qualityPicker.hidden = select.options.length < 2;
        if (qualityPicker.hidden) qualityPicker.open = false;
        singleFormat.hidden = !qualityPicker.hidden;
        singleFormat.textContent = selected ? formatText(selected) : "";
        qualityTrigger.textContent = singleFormat.textContent;
        qualityTrigger.setAttribute(
          "aria-label",
          `Quality and format: ${qualityTrigger.textContent}`,
        );
        qualityOptions.replaceChildren();
        for (const option of select.options) {
          const row = document.createElement("label");
          const radio = document.createElement("input");
          radio.type = "radio";
          radio.name = "video-quality";
          radio.value = option.value;
          radio.checked = option.selected;
          const text = document.createElement("span");
          text.textContent = option.textContent;
          radio.addEventListener("change", () => {
            select.value = radio.value;
            qualityPicker.open = false;
            qualityTrigger.focus();
            select.dispatchEvent(new Event("change"));
          });
          row.append(radio, text);
          qualityOptions.append(row);
        }
      }
      const downloadId = selected?.downloadId || data.id;
      link.href = `/api/download/${encodeURIComponent(downloadId)}?format=${encodeURIComponent(select.value)}`;
      timing.hidden = selected?.extension !== "txt";
      if (!timing.hidden && timestamps.checked) link.href += "&timestamps=1";
      reader.hidden = true;
      previewText.value = "";
    };
    select.addEventListener("change", updateLink);
    updateLink();
    result.append(label, select);
    const choices = document.createElement("fieldset");
    choices.className = "format-choices";
    const renderChoices = () => {
      const legend = document.createElement("legend");
      legend.textContent =
        operation === "video" ? "Quality and format" : "Caption format";
      choices.replaceChildren(legend);
      for (const option of select.options) {
        const item = document.createElement("label");
        const radio = document.createElement("input");
        radio.type = "radio";
        radio.name = "media-format";
        radio.value = option.value;
        radio.checked = option.selected;
        radio.addEventListener("change", () => {
          select.value = radio.value;
          select.dispatchEvent(new Event("change"));
        });
        item.append(radio, option.textContent);
        choices.append(item);
      }
    };
    if (operation === "subtitles") result.append(choices);
    select.addEventListener("change", () => {
      for (const radio of choices.querySelectorAll("input"))
        radio.checked = radio.value === select.value;
      if ((canPreview || viewer) && previewURL) {
        clearPreview();
        if (image) summary.prepend(image);
        setStatus("");
      }
    });
    label.hidden = true;
    select.hidden = true;
    choices.hidden = operation !== "subtitles";
    if (operation !== "video") {
      timestamps.addEventListener("change", updateLink);
      result.append(timing);
      const languageLabel = document.createElement("label");
      languageLabel.textContent = "Caption language ";
      languageLabel.htmlFor = "language-select";
      const languages = document.createElement("select");
      languages.id = "language-select";
      for (const language of new Set(data.formats.map((f) => f.language))) {
        const option = document.createElement("option");
        option.value = language;
        const code = language.split(" ")[0].replace(/-orig$/, "");
        let name = code;
        try {
          name =
            new Intl.DisplayNames(["en"], { type: "language" }).of(code) ||
            code;
        } catch {}
        option.textContent = `${name} (${code})${language.includes("-orig") ? " · Original" : ""}${language.includes("auto-generated") ? " · Auto-generated" : ""}`;
        languages.append(option);
      }
      const updateFormats = () => {
        const previous = select.selectedOptions[0]?.textContent;
        select.replaceChildren();
        for (const format of data.formats.filter(
          (f) => f.language === languages.value,
        )) {
          const option = document.createElement("option");
          option.value = format.id;
          option.textContent = format.label;
          option.selected = option.textContent === previous;
          select.append(option);
        }
        if (!transcript) renderChoices();
        updateLink();
      };
      languages.addEventListener("change", updateFormats);
      result.insertBefore(languageLabel, label);
      result.insertBefore(languages, label);
      updateFormats();
      link.textContent =
        operation === "transcript" ? "Download TXT" : "Download subtitles";
    }
    let expiryNote;
    const transfer = async (save = true) => {
      if (link.getAttribute("aria-disabled") === "true") return;
      const version = requestVersion;
      let chosen = select.value;
      downloadController?.abort();
      downloadController = new AbortController();
      const transferSignal = AbortSignal.any([
        downloadController.signal,
        AbortSignal.timeout(430000),
      ]);
      link.setAttribute("aria-disabled", "true");
      qualityPicker.open = false;
      qualityTrigger.setAttribute("aria-disabled", "true");
      const selectors = result.querySelectorAll("select, input, button");
      for (const control of selectors) control.disabled = true;
      setStatus(
        transcript && !save
          ? "Loading transcript…"
          : data.formats.find((f) => f.id === chosen)?.requiresProcessing
            ? data.formats.find((f) => f.id === chosen)?.extension === "mp3"
              ? "Preparing MP3 audio. This may take a few minutes…"
              : "Preparing selected quality and combining video with audio. This may take a few minutes…"
            : "Downloading your file…",
        "loading",
      );
      try {
        const reusePreview = save && previewURL && (canPreview || viewer);
        let blob;
        for (let attempt = 0; !reusePreview && attempt < 2; attempt++) {
          try {
            const response = await fetch(link.href, { signal: transferSignal });
            if (!response.ok) {
              const body = await response.json().catch(() => null);
              if (needsOriginalSite(body?.error)) {
                if (version === requestVersion)
                  showVerification(body.error.message, sourceUrl);
                return;
              }
              const failure = new Error(
                body?.error?.message ||
                  "Download failed. Submit the link again.",
              );
              failure.retryable = [404, 410, 502, 503, 504].includes(
                response.status,
              );
              throw failure;
            }
            blob = await response.blob();
            break;
          } catch (failure) {
            if (
              attempt ||
              operation !== "video" ||
              transferSignal.aborted ||
              !(failure instanceof TypeError || failure.retryable)
            )
              throw failure;
            const selected = data.formats.find((f) => f.id === chosen);
            setStatus(
              "Connection interrupted or link expired. Refreshing the same video and selected quality…",
              "loading",
            );
            const response = await fetch("/api/resolve", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                url: sourceUrl,
                operation,
                page: location.pathname,
              }),
              signal: transferSignal,
            });
            const refreshed = await response.json();
            if (needsOriginalSite(refreshed?.error)) {
              if (version === requestVersion)
                showVerification(refreshed.error.message, sourceUrl);
              return;
            }
            if (!response.ok)
              throw new Error(
                refreshed?.error?.message ||
                  "Unable to refresh this video. Submit the link again.",
              );
            if (version !== requestVersion) return;
            const equivalent = refreshed.formats?.find(
              (f) =>
                f.extension === selected?.extension &&
                f.height === selected?.height &&
                f.label === selected?.label &&
                f.language === selected?.language,
            );
            if (!equivalent || typeof refreshed.id !== "string")
              throw new Error(
                "The selected quality is no longer available. Submit the link again to review available formats.",
              );
            data = refreshed;
            select.replaceChildren();
            for (const format of data.formats) {
              const option = document.createElement("option");
              option.value = format.id;
              option.textContent = formatText(format);
              select.append(option);
            }
            select.value = chosen = equivalent.id;
            if (!choices.hidden) {
              renderChoices();
              choices.disabled = true;
            }
            updateLink();
            if (expiryNote && data.expiresAt)
              expiryNote.textContent = `Link expires at ${new Date(data.expiresAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}.`;
            setStatus(
              "Connection restored. Preparing the selected format again…",
              "loading",
            );
          }
        }
        if (version !== requestVersion) return;
        if (!reusePreview && !blob.size)
          throw new Error("The downloaded file is empty. Please retry.");
        const extension =
          data.formats.find((f) => f.id === chosen)?.extension || "mp4";
        if (transcript) {
          const text = await blob.text();
          if (version !== requestVersion) return;
          previewText.value = text;
          previewText.scrollTop = 0;
          reader.hidden = false;
          if (!save) {
            setStatus("");
            return;
          }
        }
        const objectURL = reusePreview ? previewURL : URL.createObjectURL(blob);
        if ((viewer || canPreview) && !save) {
          clearPreview();
          image?.remove();
          previewURL = objectURL;
          const player = document.createElement("video");
          player.controls = true;
          player.playsInline = true;
          player.className = "result-thumbnail";
          player.setAttribute("aria-label", data.source + " video");
          player.addEventListener("error", () => {
            if (player.isConnected)
              setStatus(
                "This browser cannot play the video. Try downloading the file.",
                "error",
              );
          });
          player.src = objectURL;
          cover.prepend(player);
          setStatus("Press play to watch the video.", "success");
          return;
        }
        const anchor = document.createElement("a");
        anchor.href = objectURL;
        anchor.download = `${(data.title || "media").replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_").slice(0, 100)}.${extension}`;
        anchor.click();
        if (!reusePreview)
          setTimeout(() => URL.revokeObjectURL(objectURL), 60000);
        setStatus(
          "File downloaded. You can choose another available format.",
          "success",
        );
      } catch (error) {
        if (version !== requestVersion) return;
        setStatus(
          error.name === "TimeoutError"
            ? "The download timed out. Submit the link again."
            : error instanceof TypeError
              ? "The connection was interrupted. Retry to refresh the download link."
              : error.message,
          "error",
        );
        if (operation === "video" || transcript) {
          const retry = document.createElement("button");
          retry.type = "button";
          retry.className = "retry-button";
          retry.textContent =
            transcript && !save ? "Reload transcript" : "Retry download";
          retry.addEventListener("click", () => transfer(save));
          status.append(retry);
        }
      } finally {
        choices.disabled = false;
        qualityTrigger.removeAttribute("aria-disabled");
        for (const control of selectors) control.disabled = false;
        link.removeAttribute("aria-disabled");
      }
    };
    (operation === "video" ? info : result).append(actions);
    actions.append(link);
    if (operation === "video") {
      const downloadControls = document.createElement("div");
      downloadControls.className = "download-controls";
      downloadControls.append(link, select, singleFormat, qualityPicker);
      actions.append(downloadControls);
    }
    if (canPreview && !result.querySelector("video")) {
      const preview = document.createElement("button");
      preview.type = "button";
      const updatePreview = () => {
        preview.hidden =
          data.formats.find((f) => f.id === select.value)?.extension !== "mp4";
      };
      updatePreview();
      select.addEventListener("change", updatePreview);
      preview.textContent = "Preview";
      preview.addEventListener("click", () => transfer(false));
      actions.append(preview);
    }
    if (viewer) select.addEventListener("change", () => transfer(false));
    link.addEventListener("click", (event) => {
      event.preventDefault();
      transfer();
    });
    if (transcript) {
      result.append(reader);
      result
        .querySelector("#language-select")
        .addEventListener("change", () => transfer(false));
      timestamps.addEventListener("change", () => transfer(false));
    }
    if (!transcript && data.expiresAt) {
      const expiry = new Date(data.expiresAt);
      if (!Number.isNaN(expiry.valueOf())) {
        const note = document.createElement("p");
        expiryNote = note;
        note.className = "result-expiry";
        note.textContent = `Link expires at ${expiry.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}.`;
        (operation === "video" ? info : result).append(note);
      }
    }
    result.hidden = false;
    if (viewer || transcript) return transfer(false);
    setStatus("");
  };
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearPreview();
    if (submit.disabled) return;
    const url = input.value.trim();
    if (!url) {
      setStatus("Paste a video link to continue.", "error");
      input.setAttribute("aria-invalid", "true");
      input.focus();
      return;
    }
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== "https:") throw new Error();
    } catch {
      setStatus("Enter a complete HTTPS link.", "error");
      input.setAttribute("aria-invalid", "true");
      input.focus();
      return;
    }
    const version = ++requestVersion;
    controller?.abort();
    downloadController?.abort();
    controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 120000);
    submit.disabled = true;
    submit.textContent = "Processing…";
    form.setAttribute("aria-busy", "true");
    result.hidden = true;
    result.replaceChildren();
    setStatus("Checking your link and available formats…", "loading");
    try {
      const response = await fetch("/api/resolve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, operation, page: location.pathname }),
        signal: controller.signal,
      });
      const data = await response.json().catch(() => {
        throw new Error(
          "The server returned an unexpected response. Please retry.",
        );
      });
      if (version !== requestVersion) return;
      if (!response.ok && needsOriginalSite(data.error)) {
        showVerification(data.error.message, url);
        return;
      }
      if (!response.ok)
        throw new Error(
          data.error?.message ||
            "Unable to process this link. Please try again.",
        );
      showResult(data, url);
    } catch (error) {
      if (version !== requestVersion) return;
      setStatus(
        error.name === "AbortError"
          ? "The request timed out. Please retry."
          : error.message || "Connection failed. Please retry.",
        "error",
      );
      const retry = document.createElement("button");
      retry.type = "button";
      retry.className = "retry-button";
      retry.textContent = "Retry";
      retry.addEventListener("click", () => form.requestSubmit());
      status.append(retry);
    } finally {
      clearTimeout(timer);
      if (version === requestVersion) {
        submit.disabled = false;
        submit.textContent = defaultLabel;
        form.removeAttribute("aria-busy");
      }
    }
  });
})();
