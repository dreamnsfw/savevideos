(() => {
  const form = document.querySelector("#conversion-form");
  if (!form) return;
  const file = document.querySelector("#conversion-file"),
    submit = document.querySelector("#convert-submit"),
    status = document.querySelector("#convert-status"),
    result = document.querySelector("#convert-result");
  const clear = form.querySelector("#convert-clear");
  const cancel = form.querySelector("#convert-cancel");
  const selection = form.querySelector("#convert-selection");
  const maxFiles = file.multiple ? 5 : 1;
  const maxBytes = 100 * 1024 * 1024;
  let controller;
  const urls = [];
  const keep = (blob) => {
    const url = URL.createObjectURL(blob);
    urls.push(url);
    return url;
  };
  const message = (text, error = false) => {
    status.textContent = text;
    status.dataset.state = error ? "error" : "";
  };
  function reset() {
    urls.splice(0).forEach((url) => URL.revokeObjectURL(url));
    result.replaceChildren();
    message("");
  }
  function updateSelection() {
    const files = Array.from(file.files);
    const total = files.reduce((bytes, item) => bytes + item.size, 0);
    const valid =
      files.length > 0 && files.length <= maxFiles && total <= maxBytes;
    selection.textContent = files.length
      ? `${files.length} selected · ${(total / 1048576).toFixed(2)} MiB`
      : "";
    submit.disabled = Boolean(controller) || !valid;
    clear.hidden = Boolean(controller) || !files.length;
    cancel.hidden = !controller;
    cancel.disabled = Boolean(controller?.signal.aborted);
    if (files.length && !valid)
      message(
        `Select up to ${maxFiles} ${maxFiles === 1 ? "file" : "files"} and 100 MiB total.`,
        true,
      );
    return valid;
  }
  file.addEventListener("change", () => {
    reset();
    updateSelection();
  });
  clear.addEventListener("click", () => {
    file.value = "";
    reset();
    updateSelection();
    file.focus();
  });
  cancel.addEventListener("click", () => {
    if (!controller || controller.signal.aborted) return;
    controller.abort();
    cancel.disabled = true;
    message("Cancelling conversion…");
  });
  updateSelection();
  function addDownload(link, filename) {
    const row = document.createElement("div");
    row.className = "conversion-download";
    const name = document.createElement("span");
    name.textContent = filename;
    link.textContent = "Download";
    link.setAttribute("aria-label", `Download ${filename}`);
    row.append(name, link);
    result.append(row);
  }
  async function convert(input, single) {
    const query = new URLSearchParams({
      tool: form.dataset.tool,
      filename: input.name,
    });
    if (form.elements.start) {
      query.set("start", form.elements.start.value);
      query.set("duration", form.elements.duration.value);
    }
    const response = await fetch("/api/convert?" + query, {
      method: "POST",
      headers: { "Content-Type": "application/octet-stream" },
      body: input,
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(240000)]),
    });
    if (!response.ok) {
      const data = await response.json().catch(() => null);
      throw new Error(data?.error?.message || "Conversion failed.");
    }
    if (!response.headers.get("content-type")?.includes("application/json")) {
      const blob = await response.blob();
      controller.signal.throwIfAborted();
      if (!blob.size) throw new Error("The converted file is empty.");

      const objectURL = keep(blob);
      const anchor = document.createElement("a");
      const extension = response.headers.get("x-output-extension") || "mp4";
      anchor.href = objectURL;
      anchor.download = `${input.name.replace(/\.[^.]+$/, "")}.${extension}`;
      anchor.className = "download-link";
      addDownload(anchor, anchor.download);
      if (single) anchor.click();

      return;
    }
    const data = await response.json();
    controller.signal.throwIfAborted();
    const format = data.formats[0],
      link = document.createElement("a");
    link.className = "download-link";
    link.href = `/api/download/${data.id}?format=${format.id}`;
    const filename = `${input.name.replace(/\.[^.]+$/, "")}.${format.extension}`;
    link.addEventListener("click", async (event) => {
      event.preventDefault();
      if (link.getAttribute("aria-disabled") === "true") return;
      link.setAttribute("aria-disabled", "true");
      try {
        const r = await fetch(link.href);
        if (!r.ok) {
          const e = await r.json();
          throw new Error(e.error?.message || "Download failed.");
        }
        const blob = await r.blob();

        const objectURL = keep(blob);
        const a = document.createElement("a");
        a.href = objectURL;
        a.download = filename;
        a.click();
        message("Converted file downloaded.");
      } catch (e) {
        message(e.message, true);
      } finally {
        link.removeAttribute("aria-disabled");
      }
    });
    addDownload(link, filename);
  }
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (controller || !updateSelection()) return;
    const files = Array.from(file.files);
    reset();
    controller = new AbortController();
    const controls = form.querySelectorAll("input");
    controls.forEach((c) => (c.disabled = true));
    form.setAttribute("aria-busy", "true");
    updateSelection();
    cancel.focus();
    let complete = 0;
    try {
      for (const input of files) {
        message(
          `Converting ${files.indexOf(input) + 1} of ${files.length} · ${input.name}`,
        );
        try {
          await convert(input, files.length === 1);
          complete++;
        } catch (error) {
          if (controller.signal.aborted)
            return message(
              complete
                ? `Conversion cancelled. ${complete} of ${files.length} converted.`
                : "Conversion cancelled.",
            );
          const note = document.createElement("p");
          note.textContent =
            input.name +
            " — " +
            (error.name === "TimeoutError"
              ? "Conversion timed out."
              : error.message);
          result.append(note);
        }
      }
      message(
        `${complete} of ${files.length} converted. ${complete ? "Save the files below before leaving this page." : "Check your files and try again."}`,
        complete !== files.length,
      );
    } finally {
      const restoreFocus = document.activeElement === cancel;
      controller = null;
      controls.forEach((c) => (c.disabled = false));
      form.removeAttribute("aria-busy");
      updateSelection();
      if (restoreFocus) submit.focus();
    }
  });
})();
