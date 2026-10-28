export function articleText(html: string): string {
  const root = new DOMParser().parseFromString(html, "text/html").body;
  for (const image of root.querySelectorAll("img")) {
    image.replaceWith(image.alt);
  }
  for (const cell of root.querySelectorAll("th:not(:last-child),td:not(:last-child)")) {
    cell.after("\t");
  }
  for (const node of root.querySelectorAll("p,li,h1,h2,h3,h4,h5,h6,tr,br,pre")) {
    node.after("\n");
  }
  return (root.textContent ?? "").trim();
}
