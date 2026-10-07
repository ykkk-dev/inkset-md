function legacyCopy(html: string, plain: string): void {
  let copied = false;
  function onCopy(event: ClipboardEvent) {
    if (!event.clipboardData) return;
    event.clipboardData.setData("text/html", html);
    event.clipboardData.setData("text/plain", plain);
    event.preventDefault();
    copied = true;
  }
  document.addEventListener("copy", onCopy);
  try {
    if (!document.execCommand("copy") || !copied) throw new Error("Copy unavailable");
  } finally {
    document.removeEventListener("copy", onCopy);
  }
}

export async function copyArticle(html: string, plain: string): Promise<void> {
  if (navigator.clipboard?.write && typeof ClipboardItem !== "undefined") {
    try {
      await navigator.clipboard.write([new ClipboardItem({
        "text/html": new Blob([html], { type: "text/html" }),
        "text/plain": new Blob([plain], { type: "text/plain" }),
      })]);
      return;
    } catch {
      // Some embedded browsers expose the modern API but reject HTML writes.
    }
  }
  legacyCopy(html, plain);
}
