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

test("a standalone image with alt text gets a caption", () => {
  const html = renderArticle("![清晨的<路口>](https://example.org/street.jpg)");
  expect(html).toContain('<figure style="');
  expect(html).toMatch(/<figcaption style="[^"]+">清晨的&lt;路口&gt;<\/figcaption><\/figure>/);
  const image = html.match(/<img [^>]+>/)?.[0] ?? "";
  expect(image.match(/style=/g)).toHaveLength(1);
  expect(image).toContain("margin:0 auto .5em");
  expect(image).not.toContain("data-figure");
});
test("inline images and images without alt text stay uncaptioned", () => {
  for (const source of ["![](https://example.org/a.jpg)", "见图 ![路口](https://example.org/a.jpg)", "- ![路口](https://example.org/a.jpg)"]) {
    const html = renderArticle(source);
    expect(html).not.toContain("<figure");
    expect(html).not.toContain("<figcaption");
  }
});

test("highlighted code uses inline colors", () => {
  const html = renderArticle("~~~ts\nconst count = 12\n~~~");
  expect(html).toContain('<span style="color:');
  expect(html).not.toContain('class="hljs');
});
test("common languages and their aliases are highlighted", () => {
  const samples: Record<string, string> = {
    py: "def greet(name):\n    return f'hi {name}'",
    go: "func main() {\n\treturn\n}",
    java: "public class App { }",
    sql: "SELECT id FROM posts WHERE draft = 0;",
    yml: "title: 墨排\ntags:\n  - markdown",
    md: "# 标题\n\n- 列表",
  };
  for (const [language, code] of Object.entries(samples)) {
    const html = renderArticle("~~~" + language + "\n" + code + "\n~~~");
    expect(html).toContain('<span style="color:');
    expect(html).not.toContain('class="hljs');
  }
});
test("unknown languages and indented code escape markup", () => {
  for (const source of ["~~~unknown\n<em>hi</em>\n~~~", "    <em>hi</em>"]) {
    expect(renderArticle(source)).toContain("&lt;em&gt;hi&lt;/em&gt;");
  }
});

describe("structure conversion", () => {
  const openingTags = (html: string) => html.match(/<[a-z][a-z0-9]*(?=[\s>])[^>]*>/g) ?? [];

  test("nested lists keep their order and each level is styled", () => {
    const html = renderArticle("- 甲\n  - 乙\n    1. 丙");
    const lists = html.match(/<(ul|ol) style="[^"]*"/g) ?? [];
    expect(lists).toHaveLength(3);
    expect(lists[0]).toContain("list-style-type:disc");
    expect(lists[1]).toContain("list-style-type:disc");
    expect(lists[2]).toContain("list-style-type:decimal");
    expect(html.match(/<li style="/g)).toHaveLength(3);
    expect(html.indexOf("甲")).toBeLessThan(html.indexOf("乙"));
    expect(html.indexOf("乙")).toBeLessThan(html.indexOf("丙"));
  });

  test("nested lists drop the paragraph-sized bottom gap", () => {
    const html = renderArticle("- 甲\n  - 乙\n\n3. 丙\n\n   4. 丁\n");
    const lists = html.match(/<(ul|ol) [^>]*>/g) ?? [];
    expect(lists).toHaveLength(4);
    for (const outer of [lists[0], lists[2]]) {
      expect(outer).toContain('style="margin:0 0 1em;');
      expect(outer).not.toContain("margin:.18em 0 0");
    }
    for (const inner of [lists[1], lists[3]]) {
      expect(inner.match(/style=/g)).toHaveLength(1);
      expect(inner).toMatch(/;margin:\.18em 0 0"/);
      expect(inner).not.toContain("data-nested");
    }
    expect(lists[3]).toContain('start="4"');
  });

  test("quotes may hold paragraphs, lists and nested quotes", () => {
    const html = renderArticle("> 第一段\n>\n> - 条目\n> > 嵌套", "#305782");
    expect(html.match(/<blockquote style="[^"]*#305782/g)).toHaveLength(2);
    const inner = html.slice(html.indexOf("<blockquote"), html.lastIndexOf("</blockquote>"));
    for (const tag of ["<p style=", "<ul style=", "<li style="]) expect(inner).toContain(tag);
    expect(inner.indexOf("嵌套")).toBeGreaterThan(inner.indexOf("条目"));
  });

  test("plain tables style every header and body cell", () => {
    const html = renderArticle("| 时段 | 人数 |\n| --- | --- |\n| 早 | 3 |\n| 晚 | 5 |");
    expect(html).toContain('<table style="border-collapse:collapse');
    expect(html.match(/<th style="[^"]*font-weight:700/g)).toHaveLength(2);
    expect(html.match(/<td style="[^"]*vertical-align:top/g)).toHaveLength(4);
    expect(html).not.toContain("text-align");
  });

  test("tables sit in a horizontal scroll wrapper and stripe even body rows", () => {
    const html = renderArticle("| 时段 | 人数 |\n| --- | --: |\n| 早 | 3 |\n| 午 | 4 |\n| 晚 | 5 |");
    expect(html).toMatch(/<section style="[^"]*overflow-x:auto[^"]*"><table /);
    expect(html).toMatch(/<\/table>\s*<\/section>/);
    const rows = html.match(/<tr[^>]*>/g) ?? [];
    expect(rows).toEqual(["<tr>", "<tr>", '<tr style="background:#f7f9f6">', "<tr>"]);
    expect(html).toContain("table-layout:fixed");
    expect(html).not.toContain("white-space:nowrap");
    expect(html).not.toMatch(/data-(stripe|wide|table-scroll)/);
  });

  test("wide tables size to content and keep headers on one line", () => {
    const html = renderArticle("| 一 | 二 | 三 | 四 | 五 |\n| - | :-: | - | - | - |\n| 1 | 2 | 3 | 4 | 5 |");
    const table = html.match(/<table [^>]*>/)?.[0] ?? "";
    expect(table.match(/style=/g)).toHaveLength(1);
    expect(table).toMatch(/table-layout:auto;width:auto;min-width:100%"/);
    const headers = html.match(/<th [^>]*>/g) ?? [];
    expect(headers).toHaveLength(5);
    for (const th of headers) {
      expect(th.match(/style=/g)).toHaveLength(1);
      expect(th).toContain("white-space:nowrap");
    }
    expect(headers[1]).toContain("text-align:center");
    expect(html).not.toContain("data-wide");
  });

  test("code blocks keep line breaks and escape plain fences", () => {
    const html = renderArticle("~~~\nif (a < b) {\n  go()\n}\n~~~");
    expect(html).toContain('<pre style="');
    expect(html).toContain('<samp style="');
    expect(html).toContain("if (a &lt; b) {\n  go()\n}");
    expect(html).not.toContain("<span");
  });

  test("inline code escapes markup and soft breaks become <br>", () => {
    const html = renderArticle("第一行 `x<y`\n第二行");
    expect(html).toContain(">x&lt;y</code>");
    expect(html).toContain("<br>");
  });

  test("unsafe link schemes are not turned into anchors", () => {
    const html = renderArticle("[点我](javascript:alert(1))");
    expect(html).not.toContain("<a ");
    expect(html).not.toContain('href="javascript');
  });

  test("every generated opening tag has at most one style attribute", () => {
    const source = "# 标题\n\n> **引** *用*\n\n- [链接](https://example.org)\n\n| a | b |\n| :-: | - |\n| 1 | 2 |\n\n~~~ts\nconst a = 1\n~~~\n\n---";
    for (const tag of openingTags(renderArticle(source))) {
      expect((tag.match(/style=/g) ?? []).length).toBeLessThanOrEqual(1);
    }
  });
});

describe("external links become footnotes", () => {
  test("external links lose their href and gain a superscript number", () => {
    const html = renderArticle("见 [官网](https://example.org)");
    expect(html).not.toContain("<a ");
    expect(html).toContain('官网<sup style="font-size:.72em;line-height:0;color:#205c39">[1]</sup>');
    expect(html).toContain("参考链接");
    expect(html).toContain("[1] https://example.org");
  });

  test("the same address reuses its number and others count up", () => {
    const html = renderArticle("[甲](https://a.example) [乙](https://b.example) [再甲](https://a.example) <https://c.example>");
    expect(html.match(/<sup [^>]*>\[1\]<\/sup>/g)).toHaveLength(2); // 甲 and 再甲 share the first number
    expect(html).toContain("再甲<sup");
    expect(html).toContain("[2] https://b.example");
    expect(html).toContain("[3] https://c.example");
    expect(html.match(/<hr /g)).toHaveLength(1);
  });

  test("anchors, mail links and unsafe schemes are left alone", () => {
    const html = renderArticle("[锚点](#top) [邮件](mailto:a@b.c) [坏](javascript:alert(1))");
    expect(html).toContain('href="#top"');
    expect(html).toContain('href="mailto:a@b.c"');
    expect(html).not.toContain("<sup");
    expect(html).not.toContain("参考链接");
  });

  test("links in lists, quotes and tables are collected", () => {
    const html = renderArticle("- [一](https://one.example)\n\n> [二](https://two.example)\n\n| 链接 |\n| --- |\n| [三](https://three.example) |");
    for (const [i, host] of ["one", "two", "three"].entries()) {
      expect(html).toContain("[" + (i + 1) + "] https://" + host + ".example");
    }
    expect(html).not.toContain("<a ");
  });

  test("reference addresses are escaped and a trailing divider is not doubled", () => {
    const html = renderArticle("[查](https://example.org/?a=1&b=2)\n\n---");
    expect(html).toContain("[1] https://example.org/?a=1&amp;b=2");
    expect(html).toMatch(/<hr [^>]*>\s*<p [^>]*>参考链接<\/p>/);
    expect(html.match(/<hr /g)).toHaveLength(1);
    expect(renderArticle("没有链接\n\n---")).not.toContain("参考链接");
  });
});

test("task list items show check glyphs instead of list markers", () => {
  const html = renderArticle("- [ ] 选题\n- [x] 配图\n- 普通项");
  const items = html.match(/<li [^>]+>[^<]*/g) ?? [];
  expect(items).toHaveLength(3);
  expect(items[0]).toMatch(/list-style-type:none[^>]*>☐ 选题$/);
  expect(items[1]).toMatch(/list-style-type:none[^>]*>☑ 配图$/);
  expect(items[2]).not.toContain("list-style-type:none");
  for (const item of items) expect(item.match(/style=/g)).toHaveLength(1);
  expect(html).not.toContain("data-task");
});
test("brackets that are not task markers stay as written", () => {
  for (const source of ["- [ ]", "- [y] 备注", "[ ] 不在列表里", "- 价格 [x] 待定"]) {
    expect(renderArticle(source)).not.toMatch(/[☐☑]/);
  }
});

test("caret and single tilde render superscript and subscript", () => {
  const html = renderArticle("x^2^ 与 H~2~O，第 1^st^ 名");
  expect(html).toMatch(/x<sup style="[^"]*vertical-align:super[^"]*">2<\/sup>/);
  expect(html).toMatch(/H<sub style="[^"]*vertical-align:sub[^"]*">2<\/sub>O/);
  expect(html).toMatch(/1<sup [^>]+>st<\/sup>/);
  expect(html).not.toContain("data-script");
  for (const tag of html.match(/<su[bp] [^>]*>/g) ?? []) expect(tag.match(/style=/g)).toHaveLength(1);
});
test("script marks keep strikethrough, spaces, escapes and code intact", () => {
  expect(renderArticle("~~删除~~")).toContain(">删除</s>");
  expect(renderArticle("a~b c~ 与 价格 ^ 上涨")).not.toMatch(/<su[bp]/);
  expect(renderArticle("\\^原样^")).not.toContain("<sup");
  expect(renderArticle("a^b\\^c^")).toMatch(/>b\^c<\/sup>/);
  expect(renderArticle("`x^2^`")).not.toContain("<sup");
});
test("footnote numbers keep the accent colour while user superscript does not", () => {
  const html = renderArticle("[链](https://a.example) 与 2^10^", "#336699");
  expect(html).toMatch(/<sup style="[^"]*color:#336699[^"]*">\[1\]<\/sup>/);
  expect(html).toMatch(/<sup style="(?![^"]*color)[^"]*">10<\/sup>/);
});
