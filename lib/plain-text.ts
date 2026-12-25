export function articleText(html: string): string {
  const root = new DOMParser().parseFromString(html, "text/html").body;
  // 代码块行号只用于显示，纯文本里去掉，免得和代码混在一起。
  for (const number of root.querySelectorAll("[data-line-number]")) number.remove();
  for (const image of root.querySelectorAll("img")) {
    image.replaceWith(image.closest("figure")?.querySelector("figcaption") ? "" : image.alt);
  }
  for (const row of root.querySelectorAll("tr")) {
    const values = Array.from(row.cells, cell => cell.textContent?.trim() ?? "");
    row.textContent = values.join("\t");
  }
  for (const node of root.querySelectorAll("p,li,h1,h2,h3,h4,h5,h6,tr,br,pre,figcaption")) {
    node.after("\n");
  }
  return (root.textContent ?? "").trim();
}
