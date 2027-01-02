import { describe, expect, test } from "bun:test";
import {
  MAX_CUSTOM_SNIPPETS, MAX_LABEL_LENGTH, MAX_SNIPPET_LENGTH, addCustomSnippet, decodeCustomSnippets, defaultLabel,
  encodeCustomSnippets, normalizeLabel, normalizeMarkdown, removeCustomSnippet, toSnippet, type CustomSnippet,
} from "../lib/custom-snippets";
import { insertSnippet } from "../lib/snippets";

const item = (id: string, markdown = "内容 " + id, label = "片段 " + id): CustomSnippet => ({ id, label, markdown });

describe("normalize", () => {
  test("名称合并空白并按码点截断", () => {
    expect(normalizeLabel("  我的   签名 ")).toBe("我的 签名");
    expect(Array.from(normalizeLabel("😀".repeat(30))).length).toBe(MAX_LABEL_LENGTH);
  });

  test("内容统一换行并去掉首尾空行，保留行首缩进", () => {
    expect(normalizeMarkdown("\r\n\n  - a\r\n  - b\n\n  ")).toBe("  - a\n  - b");
  });

  test("默认名称取第一行文字并去掉 Markdown 标记", () => {
    expect(defaultLabel("\n\n> **感谢阅读**\n>\n> 正文")).toBe("感谢阅读");
    expect(defaultLabel("## 作者简介")).toBe("作者简介");
    expect(defaultLabel("- 第一项")).toBe("第一项");
    expect(defaultLabel("一二三四五六七八九十一二三四")).toBe("一二三四五六七八九十一二");
    expect(defaultLabel("---")).toBe("---");
    expect(defaultLabel("***")).toBe("我的片段");
  });
});

describe("addCustomSnippet", () => {
  test("新片段放在最前面，空名称用默认名称", () => {
    const result = addCustomSnippet([item("a")], "  ", "# 标题\n正文\n\n", "b");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.replaced).toBe(false);
    expect(result.list.map(s => s.id)).toEqual(["b", "a"]);
    expect(result.snippet).toEqual({ id: "b", label: "标题", markdown: "# 标题\n正文" });
  });

  test("内容相同时只更新名称并移到最前，不重复保存", () => {
    const list = [item("a"), item("b", "签名")];
    const result = addCustomSnippet(list, "新名字", "签名\n", "c");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.replaced).toBe(true);
    expect(result.list).toEqual([{ id: "b", label: "新名字", markdown: "签名" }, list[0]]);
  });

  test("空白、过长或数量已满时返回错误", () => {
    expect(addCustomSnippet([], "x", " \n\t ", "a").ok).toBe(false);
    expect(addCustomSnippet([], "x", "字".repeat(MAX_SNIPPET_LENGTH + 1), "a").ok).toBe(false);
    const full = Array.from({ length: MAX_CUSTOM_SNIPPETS }, (_, i) => item(String(i)));
    const result = addCustomSnippet(full, "x", "新的内容", "new");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain(String(MAX_CUSTOM_SNIPPETS));
    // 已满时仍可更新已有内容的名称
    expect(addCustomSnippet(full, "改名", full[3].markdown, "new").ok).toBe(true);
  });

  test("删除只移除对应 id", () => {
    expect(removeCustomSnippet([item("a"), item("b")], "a").map(s => s.id)).toEqual(["b"]);
    expect(removeCustomSnippet([item("a")], "x").map(s => s.id)).toEqual(["a"]);
  });
});

describe("storage", () => {
  test("编码后可原样读回", () => {
    const list = [item("a", "> 引用\n>\n> 第二段"), item("b")];
    expect(decodeCustomSnippets(encodeCustomSnippets(list))).toEqual(list);
  });

  test("损坏、版本不符或非数组时返回空列表", () => {
    expect(decodeCustomSnippets(null)).toEqual([]);
    expect(decodeCustomSnippets("{oops")).toEqual([]);
    expect(decodeCustomSnippets(JSON.stringify({ version: 2, items: [item("a")] }))).toEqual([]);
    expect(decodeCustomSnippets(JSON.stringify({ version: 1, items: "x" }))).toEqual([]);
  });

  test("忽略损坏、重复、空白和过长条目，并限制数量", () => {
    const raw = JSON.stringify({ version: 1, items: [
      item("a"), { id: "b" }, item("a", "重复 id"), item("c", "  \n "), item("d", "字".repeat(MAX_SNIPPET_LENGTH + 1)),
      { id: "e", label: "", markdown: "## 无名" }, null, 42,
    ] });
    expect(decodeCustomSnippets(raw)).toEqual([item("a"), { id: "e", label: "无名", markdown: "## 无名" }]);
    const many = Array.from({ length: MAX_CUSTOM_SNIPPETS + 5 }, (_, i) => item(String(i)));
    expect(decodeCustomSnippets(encodeCustomSnippets(many)).length).toBe(MAX_CUSTOM_SNIPPETS);
  });
});

describe("toSnippet", () => {
  test("转成可插入的片段，说明文字为单行预览", () => {
    const snippet = toSnippet(item("a", "> **签名**\n>\n> " + "长".repeat(60), "签名"));
    expect(snippet.id).toBe("custom:a");
    expect(snippet.label).toBe("签名");
    expect(snippet.hint).not.toContain("\n");
    expect(Array.from(snippet.hint).length).toBe(40);
    expect(snippet.select).toBeUndefined();
  });

  test("插入时与内置块一样补足空行，光标落在片段之后", () => {
    const snippet = toSnippet(item("a", "**作者**：KK"));
    const result = insertSnippet("第一段\n第二段", 3, 3, snippet);
    expect(result.text).toBe("第一段\n\n**作者**：KK\n\n第二段");
    expect(result.selectionStart).toBe(result.text.indexOf("KK") + 3);
  });
});
