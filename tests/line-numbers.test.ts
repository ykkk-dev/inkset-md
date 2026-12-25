import { describe, expect, test } from "bun:test";
import { renderArticle } from "../lib/render";
import { splitHighlightedLines } from "../lib/line-numbers";

const fence = (info: string, code: string) => "```" + info + "\n" + code + "\n```\n";
const pre = (html: string) => html.slice(html.indexOf("<pre"), html.indexOf("</pre>") + 6);
const openingTags = (html: string) => html.match(/<[a-z][a-z0-9]*(?=[\s>])[^>]*>/g) ?? [];
const numbers = (html: string) => Array.from(html.matchAll(/<span data-line-number="" style="([^"]*)">(\d+)<\/span>/g), m => ({ style: m[1], text: m[2] }));

function balanced(fragment: string) {
  let depth = 0;
  for (const tag of fragment.match(/<\/?span[^>]*>/g) ?? []) {
    depth += tag.startsWith("</") ? -1 : 1;
    if (depth < 0) return false;
  }
  return depth === 0;
}

// 每个行块单独检查 span 是否配对。
function lineFragments(html: string) {
  return html.split('<span style="display:block;').slice(1);
}

describe("code block line numbers", () => {
  test("language plus line-numbers and aliases add numbered lines", () => {
    for (const flag of ["line-numbers", "linenumbers", "show-line-numbers", "showLineNumbers", "LINE-NUMBERS", "ShowLineNumbers"]) {
      const html = renderArticle(fence("ts " + flag, "const a = 1;\nlet b = 2;"));
      const nums = numbers(html);
      expect(nums.map(n => n.text)).toEqual(["1", "2"]);
      expect(html).toContain('<span style="color:#804783">const</span>');
      for (const n of nums) {
        expect(n.style).toContain("user-select:none");
        expect(n.style).toContain("text-align:right");
        expect(n.style).toContain("tabular-nums");
        expect(n.style).toContain("min-width:1ch");
        expect(n.style).toContain("color:#617069");
      }
    }
  });

  test("line numbers work without a language and keep markup escaped", () => {
    const html = renderArticle(fence("line-numbers", "if (a < b) {\n  go()\n}"));
    expect(numbers(html).map(n => n.text)).toEqual(["1", "2", "3"]);
    expect(html).toContain("if (a &lt; b) {");
    expect(html).not.toContain("color:#804783");
  });

  test("flag before the language still highlights", () => {
    const html = renderArticle(fence("line-numbers ts", "const a = 1;"));
    expect(numbers(html)).toHaveLength(1);
    expect(html).toContain('<span style="color:#804783">const</span>');
  });

  test("multi-line highlighted tokens are balanced on every line", () => {
    const code = "const a = 1;\n/* multi\n   line comment */\nconst s = `x\n${a}\ny`;\nend";
    const html = renderArticle(fence("ts line-numbers", code));
    expect(numbers(html).map(n => n.text)).toEqual(["1", "2", "3", "4", "5", "6", "7"]);
    const fragments = lineFragments(html);
    expect(fragments).toHaveLength(7);
    // 片段从行块开始标签的属性处截取，补回开头的 <span 再检查配对。
    for (const fragment of fragments) expect(balanced("<span " + fragment)).toBe(true);
    // 注释颜色在跨行后继续保留
    const commentLines = fragments.filter(f => f.includes("multi") || f.includes("line comment"));
    expect(commentLines).toHaveLength(2);
    for (const f of commentLines) expect(f).toContain('<span style="color:#617069">');
    expect(splitHighlightedLines('<span style="color:#617069">a\nb</span>')).toEqual([
      '<span style="color:#617069">a</span>',
      '<span style="color:#617069">b</span>',
    ]);
  });

  test("html special characters stay escaped", () => {
    const html = renderArticle(fence("line-numbers", "<div class=\"a\">&</div>\n<b>"));
    expect(html).toContain("&lt;div class=&quot;a&quot;&gt;&amp;&lt;/div&gt;");
    expect(html).toContain("&lt;b&gt;");
    expect(html).not.toContain("<div");
    expect(html).not.toContain("<b>");
  });

  test("blank lines are preserved and widths follow the digit count", () => {
    const short = renderArticle(fence("line-numbers", "a\n\nb"));
    expect(numbers(short).map(n => n.text)).toEqual(["1", "2", "3"]);
    expect(short).toContain(">2</span>\n</span>");

    const lines = Array.from({ length: 12 }, (_, i) => "line " + (i + 1));
    lines[4] = "";
    const html = renderArticle(fence("js line-numbers", lines.join("\n")));
    const nums = numbers(html);
    expect(nums.map(n => n.text)).toEqual(lines.map((_, i) => String(i + 1)));
    for (const n of nums) expect(n.style).toContain("min-width:2ch");
    expect(html).toContain("padding-left:4ch;text-indent:-4ch");
    expect(html).toContain(">5</span>\n</span>");
    // 末尾换行不额外生成一行，与普通代码块一致
    expect(nums).toHaveLength(12);
  });

  test("every element keeps a single style attribute", () => {
    const html = renderArticle(fence("ts showLineNumbers", "/* a\nb */\n\nconst x = '<';") + "\n\n| a | b |\n| :-: | - |\n| 1 | 2 |");
    for (const tag of openingTags(html)) {
      expect((tag.match(/style=/g) ?? []).length).toBeLessThanOrEqual(1);
    }
    for (const tag of openingTags(html).filter(t => t.startsWith("<span"))) {
      expect(tag.match(/style=/g)).toHaveLength(1);
    }
  });

  test("code blocks without the flag are unchanged", () => {
    for (const info of ["ts", "", "unknown", "ts show-lines", "js linenumber"]) {
      const html = renderArticle(fence(info, "const a = 1;\n\n/* x\ny */"));
      expect(html).not.toContain("data-line-number");
      expect(html).not.toContain("display:block");
    }
    expect(pre(renderArticle(fence("", "if (a < b) {\n  go()\n}")))).toContain("<samp style=\"font-family:Menlo,Consolas,monospace;font-size:.86em\">if (a &lt; b) {\n  go()\n}\n</samp>");
    const indented = renderArticle("    line-numbers\n    <b>\n");
    expect(indented).not.toContain("data-line-number");
  });
});
