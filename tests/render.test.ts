import { describe, expect, test } from "bun:test";
import { renderArticle } from "../lib/render";

describe("article rendering", () => {
  test("an empty draft has no clipboard payload", () => {
    expect(renderArticle("  \n ")).toBe("");
  });
  test("headings, emphasis and quotes carry styles without a stylesheet", () => {
    const html = renderArticle("# 街巷\n\n> **清晨**");
    for (const tag of ["section", "h1", "blockquote", "strong"]) {
      expect(html).toContain("<" + tag + ' style="');
    }
  });
  test("user HTML stays visible as text", () => {
    expect(renderArticle("<aside>原稿</aside>")).toContain("&lt;aside&gt;");
  });
});

test("preset colors reach both headings and quotation styles", () => {
  for (const color of ["#205c39", "#a34f42", "#305782", "#543210"]) {
    const html = renderArticle("## 章节\n\n> 引文", color);
    expect(html.match(new RegExp(color, "g"))?.length).toBeGreaterThan(1);
  }
});
test("invalid theme values fall back to the default", () => {
  expect(renderArticle("# 标题", "red;opacity:0")).toBe(renderArticle("# 标题"));
});

test("aligned table cells retain a single merged style", () => {
  const html = renderArticle("| 名称 | 数量 |\n| :--- | ---: |\n| 木梳 | 2 |");
  const cells = html.match(/<t[dh] [^>]+>/g) ?? [];
  expect(cells).toHaveLength(4);
  for (const [i, cell] of cells.entries()) {
    expect(cell.match(/style=/g)).toHaveLength(1);
    expect(cell).toContain(i % 2 ? "text-align:right" : "text-align:left");
  }
});
test("image alt text survives responsive sizing", () => {
  const html = renderArticle("![路口](https://example.org/street.jpg)");
  expect(html).toContain('alt="路口"');
  expect(html).toContain("max-width:100%");
});

test("highlighted code uses inline colors", () => {
  const html = renderArticle("~~~ts\nconst count = 12\n~~~");
  expect(html).toContain('<span style="color:');
  expect(html).not.toContain('class="hljs');
});
test("unknown languages and indented code escape markup", () => {
  for (const source of ["~~~unknown\n<em>hi</em>\n~~~", "    <em>hi</em>"]) {
    expect(renderArticle(source)).toContain("&lt;em&gt;hi&lt;/em&gt;");
  }
});
