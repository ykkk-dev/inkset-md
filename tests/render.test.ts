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
