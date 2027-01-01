import { describe, expect, test } from "bun:test";
import {
  decodeTypography, defaultTypography, encodeTypography, fontSizes, isDefaultTypography, lineHeights,
  normalizeTypography, typographyKey,
} from "../lib/typography";
import { renderArticle } from "../lib/render";
import { articleStyles } from "../lib/styles";

const indented = { ...defaultTypography, indent: true };

describe("typography settings", () => {
  test("defaults match the original 17px / 1.78 rendering without indent", () => {
    expect(defaultTypography).toEqual({ fontSize: 17, lineHeight: 1.78, indent: false, headingNumbers: "off" });
    expect(fontSizes).toContain(17);
    expect(lineHeights).toContain(1.78);
    expect(isDefaultTypography(defaultTypography)).toBe(true);
    expect(isDefaultTypography({ ...defaultTypography, indent: true })).toBe(false);
    expect(typographyKey).not.toBe("md-wechat:draft:v1");
  });

  test("stored settings round-trip", () => {
    const value = { fontSize: 15, lineHeight: 2, indent: true, headingNumbers: "off" } as const;
    expect(decodeTypography(encodeTypography(value))).toEqual(value);
  });

  test("missing, broken or unknown stored settings fall back to defaults", () => {
    for (const raw of [null, "", "{", "null", "[]", '"x"', '{"version":2,"fontSize":15,"indent":true}']) {
      expect(decodeTypography(raw)).toEqual(defaultTypography);
    }
  });

  test("invalid fields fall back individually", () => {
    expect(decodeTypography('{"version":1,"fontSize":99,"lineHeight":2,"indent":true}'))
      .toEqual({ fontSize: 17, lineHeight: 2, indent: true, headingNumbers: "off" });
    expect(decodeTypography('{"version":1,"fontSize":16,"lineHeight":"2","indent":"yes"}'))
      .toEqual({ fontSize: 16, lineHeight: 1.78, indent: false, headingNumbers: "off" });
    expect(normalizeTypography(undefined)).toEqual(defaultTypography);
    expect(normalizeTypography({ fontSize: "15", indent: 1 })).toEqual(defaultTypography);
  });
});

describe("typography rendering", () => {
  test("default typography leaves output unchanged", () => {
    const source = "# 标题\n\n正文\n\n> 引用\n\n- 列表";
    expect(renderArticle(source, undefined, defaultTypography)).toBe(renderArticle(source));
    expect(renderArticle(source)).not.toContain("text-indent");
    expect(renderArticle(source)).not.toContain("data-indent");
  });

  test("font size and line height are written on the outer section", () => {
    const html = renderArticle("正文", undefined, { fontSize: 15, lineHeight: 1.6, indent: false });
    expect(html).toMatch(/^<section style="[^"]*font-size:15px;line-height:1\.6;/);
    expect(articleStyles(undefined, { fontSize: 18, lineHeight: 2, indent: false }).section).toContain("font-size:18px;line-height:2;");
  });

  test("invalid typography values fall back to defaults", () => {
    const bad = { fontSize: 40, lineHeight: 9, indent: false } as never;
    expect(renderArticle("正文", undefined, bad)).toBe(renderArticle("正文"));
  });

  test("indent applies to normal body paragraphs with a single style attribute", () => {
    const html = renderArticle("第一段\n\n第二段", undefined, indented);
    expect(html.match(/<p style="margin:0 0 1em;text-indent:2em">/g)).toHaveLength(2);
    expect(html).not.toContain("data-indent");
  });

  test("indent skips headings, quotes, lists, code, figures and standalone images", () => {
    const source = [
      "# 标题", "正文", "> 引用段落", "- 松散项一\n\n- 松散项二", "1. 有序项",
      "![图注](a.png)", "![](b.png)", "[![链接图](c.png)](#top)", "~~~\ncode\n~~~",
      "| 列 |\n| --- |\n| 值 |",
    ].join("\n\n");
    const html = renderArticle(source, undefined, indented);
    expect(html).toContain('<p style="margin:0 0 1em;text-indent:2em">正文</p>');
    expect(html.match(/text-indent:2em/g)).toHaveLength(1);
    expect(html).not.toContain("data-indent");
    for (const tag of html.match(/<[a-z][a-z0-9]*\b[^>]*>/g) ?? []) {
      expect((tag.match(/\sstyle="/g) ?? []).length).toBeLessThanOrEqual(1);
    }
  });

  test("paragraphs with inline images and text are still indented", () => {
    const html = renderArticle("文字 ![图](a.png) 继续", undefined, indented);
    expect(html).toContain('<p style="margin:0 0 1em;text-indent:2em">文字 ');
  });

  test("generated reference list is not indented", () => {
    const html = renderArticle("见 [官网](https://example.org)\n\n正文", undefined, indented);
    expect(html).toContain('<p style="margin:0 0 1em">参考链接</p>');
    expect(html).toContain('<p style="margin:0 0 1em">[1] https://example.org</p>');
  });

  test("theme color and typography combine", () => {
    const html = renderArticle("## 章节\n\n正文", "#a34f42", { fontSize: 18, lineHeight: 2, indent: true });
    expect(html).toContain("font-size:18px;line-height:2;");
    expect(html).toContain("color:#a34f42");
    expect(html).toContain("text-indent:2em");
  });
});
