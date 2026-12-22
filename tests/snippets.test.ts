import { describe, expect, test } from "bun:test";
import { insertSnippet, snippets, type Snippet } from "../lib/snippets";
import { renderArticle } from "../lib/render";

const byId = (id: Snippet["id"]) => snippets.find(s => s.id === id)!;
const divider = byId("divider");
const quote = byId("quote-card");
const follow = byId("follow-guide");

describe("snippet definitions", () => {
  test("提供分割线、引用卡片与文末关注引导三个块", () => {
    expect(snippets.map(s => s.id)).toEqual(["divider", "quote-card", "follow-guide"]);
    expect(snippets.map(s => s.label)).toEqual(["分割线", "引用卡片", "文末关注引导"]);
  });

  test("每个块都有说明文字，且片段本身不含首尾空行", () => {
    for (const snippet of snippets) {
      expect(snippet.hint.trim().length).toBeGreaterThan(0);
      expect(snippet.markdown).toBe(snippet.markdown.trim());
      expect(snippet.markdown.length).toBeGreaterThan(0);
    }
  });

  test("引用卡片的占位范围正好覆盖占位文字", () => {
    expect(quote.select).toBeDefined();
    const [from, to] = quote.select!;
    expect(quote.markdown.slice(from, to)).toBe("在这里写下想强调的一句话或一段摘录。");
  });
});

describe("insertSnippet", () => {
  test("空文档直接插入片段并补一个结尾换行", () => {
    expect(insertSnippet("", 0, 0, divider)).toEqual({ text: "---\n", selectionStart: 4, selectionEnd: 4 });
    expect(insertSnippet("  \n ", 2, 2, divider).text).toBe("---\n");
  });

  test("在文末插入时与前文隔一个空行", () => {
    expect(insertSnippet("正文", 2, 2, divider).text).toBe("正文\n\n---\n");
    expect(insertSnippet("正文\n", 3, 3, divider).text).toBe("正文\n\n---\n");
    expect(insertSnippet("正文\n\n", 4, 4, divider).text).toBe("正文\n\n---\n");
    expect(insertSnippet("正文\n\n\n", 5, 5, divider).text).toBe("正文\n\n\n---\n");
  });

  test("在开头插入时与后文隔一个空行", () => {
    const result = insertSnippet("# 标题", 0, 0, divider);
    expect(result.text).toBe("---\n\n# 标题");
    expect(result.selectionStart).toBe(4);
  });

  test("在行中间插入时把片段放到独立的块中", () => {
    expect(insertSnippet("前文后文", 2, 2, divider).text).toBe("前文\n\n---\n\n后文");
  });

  test("光标在行尾或下一行行首时结果一致", () => {
    const atLineEnd = insertSnippet("第一段\n第二段", 3, 3, divider);
    const atNextStart = insertSnippet("第一段\n第二段", 4, 4, divider);
    expect(atLineEnd.text).toBe("第一段\n\n---\n\n第二段");
    expect(atNextStart.text).toBe(atLineEnd.text);
  });

  test("已有空行时不再重复补空行", () => {
    expect(insertSnippet("上\n\n下", 3, 3, divider).text).toBe("上\n\n---\n\n下");
    expect(insertSnippet("上\n \n下", 4, 4, divider).text).toBe("上\n \n---\n\n下");
  });

  test("有选区时替换选中内容，反向选区同样处理", () => {
    expect(insertSnippet("abcdef", 2, 4, divider).text).toBe("ab\n\n---\n\nef");
    expect(insertSnippet("abcdef", 4, 2, divider).text).toBe("ab\n\n---\n\nef");
    expect(insertSnippet("ab\nXXX\ncd", 3, 6, divider).text).toBe("ab\n\n---\n\ncd");
    expect(insertSnippet("全部替换", 0, 4, divider).text).toBe("---\n");
  });

  test("选区越界或非法时收拢到文本范围内", () => {
    expect(insertSnippet("正文", -5, 99, divider).text).toBe("---\n");
    expect(insertSnippet("正文", Number.NaN, Number.NaN, divider).text).toBe("正文\n\n---\n");
    expect(insertSnippet("正文", 1.7, 1.2, divider).text).toBe("正\n\n---\n\n文");
  });

  test("没有占位文字时光标落在片段之后的下一行", () => {
    const end = insertSnippet("正文", 2, 2, divider);
    expect(end.text.slice(end.selectionStart)).toBe("");
    expect(end.text[end.selectionStart - 1]).toBe("\n");

    const middle = insertSnippet("上\n\n下", 3, 3, divider);
    expect(middle.text.slice(0, middle.selectionStart)).toBe("上\n\n---\n");
    expect(middle.selectionStart).toBe(middle.selectionEnd);

    const start = insertSnippet("# 标题", 0, 0, follow);
    expect(start.text.slice(0, start.selectionStart)).toBe(follow.markdown + "\n");
  });

  test("引用卡片插入后选中占位文字", () => {
    for (const [text, pos] of [["", 0], ["正文", 2], ["前后", 1]] as const) {
      const result = insertSnippet(text, pos, pos, quote);
      expect(result.text.slice(result.selectionStart, result.selectionEnd)).toBe("在这里写下想强调的一句话或一段摘录。");
    }
  });

  test("不修改原字符串，连续插入多个块也保持空行分隔", () => {
    const source = "开头";
    const first = insertSnippet(source, source.length, source.length, divider);
    const second = insertSnippet(first.text, first.selectionStart, first.selectionEnd, quote);
    expect(source).toBe("开头");
    expect(second.text).toBe("开头\n\n---\n\n" + quote.markdown + "\n");
  });
});

describe("snippets render cleanly for WeChat", () => {
  test("分割线渲染为带样式的 hr", () => {
    const html = renderArticle(insertSnippet("上\n\n下", 3, 3, divider).text);
    expect(html).toContain('<hr style="');
    expect(html).not.toContain("<h2");
  });

  test("紧跟段落后插入的分割线不会把上文变成标题", () => {
    const result = insertSnippet("一段话", 3, 3, divider);
    const html = renderArticle(result.text);
    expect(html).toContain("<p style=");
    expect(html).not.toContain("<h2");
    expect(html).toContain("<hr");
  });

  test("引用卡片渲染为 blockquote，含加粗标题与正文段落", () => {
    const html = renderArticle(quote.markdown);
    expect(html).toMatch(/<blockquote style="[^"]*border-left:3px solid/);
    expect(html).toContain(">引用标题</strong>");
    expect(html).toContain("在这里写下想强调的一句话或一段摘录。");
    expect(html.match(/<p style=/g)).toHaveLength(2);
  });

  test("文末关注引导渲染为引用卡片，强调点赞在看转发", () => {
    const html = renderArticle("正文\n\n" + follow.markdown);
    expect(html).toContain("<blockquote style=");
    expect(html).toContain(">感谢阅读</strong>");
    expect(html).toContain(">点赞、在看、转发</strong>");
    expect(html).not.toContain("<hr");
  });

  test("每个块插入正文中间后都保持单一 style 属性且不残留 Markdown 标记", () => {
    for (const snippet of snippets) {
      const result = insertSnippet("前文\n\n后文", 4, 4, snippet);
      const html = renderArticle(result.text);
      expect(html).toContain("前文");
      expect(html).toContain("后文");
      expect(html).not.toContain("&gt;");
      expect(html).not.toContain("**");
      for (const tag of html.match(/<[a-z][^>]*>/g) ?? []) {
        expect(tag.match(/style="/g)?.length ?? 0).toBeLessThanOrEqual(1);
      }
    }
  });
});
