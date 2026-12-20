import { describe, expect, test } from "bun:test";
import {
  isSupportedMarkdownFile,
  MAX_IMPORT_BYTES,
  normalizeImportedMarkdown,
  readMarkdownFile,
  suggestExportFilename,
} from "../lib/markdown-file";

function fakeFile(name: string, content: string, size = new TextEncoder().encode(content).byteLength) {
  return {
    name,
    size,
    async text() {
      return content;
    },
  };
}

describe("isSupportedMarkdownFile", () => {
  test("接受常见 Markdown 与纯文本后缀且不区分大小写", () => {
    expect(isSupportedMarkdownFile("article.md")).toBe(true);
    expect(isSupportedMarkdownFile("NOTE.MARKDOWN")).toBe(true);
    expect(isSupportedMarkdownFile("draft.mdown")).toBe(true);
    expect(isSupportedMarkdownFile("post.mkd")).toBe(true);
    expect(isSupportedMarkdownFile("plain.txt")).toBe(true);
  });

  test("拒绝其他格式或无后缀文件名", () => {
    expect(isSupportedMarkdownFile("photo.png")).toBe(false);
    expect(isSupportedMarkdownFile("doc.docx")).toBe(false);
    expect(isSupportedMarkdownFile("README")).toBe(false);
    expect(isSupportedMarkdownFile(".md")).toBe(true);
  });
});

describe("normalizeImportedMarkdown", () => {
  test("去掉 UTF-8 BOM 并统一换行为 LF", () => {
    expect(normalizeImportedMarkdown("\uFEFF# 标题\r\n第一段\r第二段\n")).toBe("# 标题\n第一段\n第二段\n");
  });
});

describe("suggestExportFilename", () => {
  test("优先使用第一个标题并去除行内标记与非法字符", () => {
    expect(suggestExportFilename("\n# **清晨**的路口：a/b?c\n\n正文")).toBe("清晨的路口：a b c.md");
    expect(suggestExportFilename("## [链接标题](https://example.com) ##")).toBe("链接标题.md");
  });

  test("忽略代码块内的井号注释", () => {
    const md = "```sh\n# not a heading\necho hi\n```\n\n# 真正标题";
    expect(suggestExportFilename(md)).toBe("真正标题.md");
  });

  test("无标题时回退到首个正文行或默认名称", () => {
    expect(suggestExportFilename("---\n\n> 一段摘录")).toBe("一段摘录.md");
    expect(suggestExportFilename("   \n\n  ")).toBe("墨排文稿.md");
    expect(suggestExportFilename("# .../?*...")).toBe("墨排文稿.md");
  });

  test("超长标题会被截断在合理长度内", () => {
    const long = "# " + "字".repeat(100);
    const name = suggestExportFilename(long);
    expect(name.endsWith(".md")).toBe(true);
    expect(Array.from(name.slice(0, -3)).length).toBe(60);
  });
});

describe("readMarkdownFile", () => {
  test("成功读取并规范化合法 Markdown 文件", async () => {
    const res = await readMarkdownFile(fakeFile("note.md", "\uFEFF# Hello\r\nWorld"));
    expect(res).toEqual({ ok: true, content: "# Hello\nWorld", name: "note.md" });
  });

  test("拦截不支持的扩展名、超大文件与二进制内容", async () => {
    const badExt = await readMarkdownFile(fakeFile("a.pdf", "%PDF"));
    expect(badExt.ok).toBe(false);

    const tooBig = await readMarkdownFile(fakeFile("big.md", "x", MAX_IMPORT_BYTES + 1));
    expect(tooBig.ok).toBe(false);

    const binary = await readMarkdownFile(fakeFile("bin.txt", "abc\0def"));
    expect(binary.ok).toBe(false);
  });
});
