(() => {
  const form = document.querySelector("#conversion-form");
  if (!form) return;
  const file = document.querySelector("#conversion-file"),
    submit = document.querySelector("#convert-submit"),
    status = document.querySelector("#convert-status"),
    result = document.querySelector("#convert-result");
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
  file.addEventListener("change", reset);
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
    const format = data.formats[0],
      link = document.createElement("a");
    link.className = "download-link";
    link.href = `/api/download/${data.id}?format=${format.id}`;
    const filename = `${input.name.replace(/\.[^.]+$/, "")}.${format.extension}`;
    link.addEventListener("click", async (event) => {
      event.preventDefault();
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
    if (controller) return;
    const files = Array.from(file.files);
    if (
      !files.length ||
      files.length > 5 ||
      files.reduce((n, f) => n + f.size, 0) > 104857600
    )
      return message("Choose 1–5 files, up to 100 MiB in total.", true);
    reset();
    controller = new AbortController();
    const controls = form.querySelectorAll("input, #convert-submit");
    controls.forEach((c) => (c.disabled = true));
    form.setAttribute("aria-busy", "true");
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
            return message("Conversion cancelled.");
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
      controller = null;
      controls.forEach((c) => (c.disabled = false));
      form.removeAttribute("aria-busy");
    }
  });
  document
    .querySelector("#convert-cancel")
    ?.addEventListener("click", () => controller?.abort());
})();
