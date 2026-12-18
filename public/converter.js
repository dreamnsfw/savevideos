(() => {
  const form = document.querySelector("#conversion-form");
  if (!form) return;
  const file = document.querySelector("#conversion-file"),
    submit = document.querySelector("#convert-submit"),
    status = document.querySelector("#convert-status"),
    result = document.querySelector("#convert-result");
  let controller, objectURL;
  const message = (text, error = false) => {
    status.textContent = text;
    status.dataset.state = error ? "error" : "";
  };
  file.addEventListener("change", () => {
    result.replaceChildren();
    message("");
    if (objectURL) URL.revokeObjectURL(objectURL);
  });
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const input = file.files[0];
    if (!input) {
      message("Choose a video file first.", true);
      file.focus();
      return;
    }
    if (input.size > 104857600) {
      message("The maximum upload size is 100 MiB.", true);
      return;
    }
    controller?.abort();
    controller = new AbortController();
    submit.disabled = true;
    form.setAttribute("aria-busy", "true");
    result.replaceChildren();
    message("Uploading and converting your file. Keep this page open…");
    const query = new URLSearchParams({
      tool: form.dataset.tool,
      filename: input.name,
    });
    if (form.elements.start) {
      query.set("start", form.elements.start.value);
      query.set("duration", form.elements.duration.value);
    }
    try {
      const response = await fetch("/api/convert?" + query, {
        method: "POST",
        headers: { "Content-Type": "application/octet-stream" },
        body: input,
        signal: AbortSignal.any([
          controller.signal,
          AbortSignal.timeout(240000),
        ]),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error?.message || "Conversion failed.");
      }
      if (!response.headers.get("content-type")?.includes("application/json")) {
        const blob = await response.blob();
        if (!blob.size) throw new Error("The converted file is empty.");
        if (objectURL) URL.revokeObjectURL(objectURL);
        objectURL = URL.createObjectURL(blob);
        const anchor = document.createElement("a");
        const extension = response.headers.get("x-output-extension") || "mp4";
        anchor.href = objectURL;
        anchor.download = `${input.name.replace(/\.[^.]+$/, "")}.${extension}`;
        anchor.click();
        message("Converted file downloaded.");
        return;
      }
      const data = await response.json();
      const format = data.formats[0],
        link = document.createElement("a");
      link.className = "download-link";
      link.href = `/api/download/${data.id}?format=${format.id}`;
      link.textContent = `Download ${format.extension.toUpperCase()} · ${(format.size / 1048576).toFixed(2)} MiB`;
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
          if (objectURL) URL.revokeObjectURL(objectURL);
          objectURL = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = objectURL;
          a.download = `${data.title || "converted"}.${format.extension}`;
          a.click();
          message("Converted file downloaded.");
        } catch (e) {
          message(e.message, true);
        } finally {
          link.removeAttribute("aria-disabled");
        }
      });
      result.append(link);
      message(
        "Conversion complete. Download your file before the link expires in five minutes.",
      );
    } catch (error) {
      message(
        error.name === "TimeoutError"
          ? "Conversion timed out. Try a smaller file."
          : error.message,
        true,
      );
    } finally {
      submit.disabled = false;
      form.removeAttribute("aria-busy");
    }
  });
  document.querySelector("#convert-cancel")?.addEventListener("click", () => {
    controller?.abort();
    message("Conversion cancelled. You can select another file.");
  });
})();
