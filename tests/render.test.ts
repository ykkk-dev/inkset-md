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
