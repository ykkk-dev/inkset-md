import { describe, expect, test } from "bun:test";
import { toChineseNumber } from "../lib/heading-numbers";
import { renderArticle } from "../lib/render";
import { decodeTypography, defaultTypography, encodeTypography, isDefaultTypography, type Typography } from "../lib/typography";

const chinese: Typography = { ...defaultTypography, headingNumbers: "chinese" };
const numeric: Typography = { ...defaultTypography, headingNumbers: "numeric" };

function headings(source: string, typography: Typography = numeric): string[] {
  const html = renderArticle(source, undefined, typography);
  return Array.from(html.matchAll(/<h([1-6]) style="[^"]*">([\s\S]*?)<\/h\1>/g), match => "h" + match[1] + ":" + match[2]);
}

const doc = (...blocks: string[]) => blocks.join("\n\n");
const article = doc("# 城市漫步", "## 老街", "### 早餐", "### 手艺", "#### 木作", "#### 刺绣", "## 新城", "### 广场");

describe("automatic heading numbering", () => {
  test("is disabled by default", () => {
    expect(defaultTypography.headingNumbers).toBe("off");
    expect(headings("## 开端", defaultTypography)).toEqual(["h2:开端"]);
    expect(renderArticle(article, undefined, { ...defaultTypography, headingNumbers: "off" })).toBe(renderArticle(article));
  });

  test("numeric numbering follows hierarchy and skips the article title", () => {
    expect(headings(article)).toEqual([
      "h1:城市漫步", "h2:1 老街", "h3:1.1 早餐", "h3:1.2 手艺",
      "h4:1.2.1 木作", "h4:1.2.2 刺绣", "h2:2 新城", "h3:2.1 广场",
    ]);
  });

  test("Chinese numbering uses traditional levels", () => {
    expect(headings(doc(article, "#### 细节", "##### 补充", "###### 注"), chinese)).toEqual([
      "h1:城市漫步", "h2:一、老街", "h3:（一）早餐", "h3:（二）手艺",
      "h4:1. 木作", "h4:2. 刺绣", "h2:二、新城", "h3:（一）广场",
      "h4:1. 细节", "h5:（1）补充", "h6:2.1.1.1.1 注",
    ]);
  });

  test("multiple h1 headings are numbered as sections and setext headings work", () => {
    expect(headings(doc("# 甲", "## 甲一", "# 乙"))).toEqual(["h1:1 甲", "h2:1.1 甲一", "h1:2 乙"]);
    expect(headings(doc(["文章总标题", "==="].join("\n"), ["清晨的街道", "---"].join("\n")), chinese))
      .toEqual(["h1:文章总标题", "h2:一、清晨的街道"]);
  });

  test("skipped levels and headings without a higher parent are handled", () => {
    expect(headings(doc("#### 提前出现", "## 正文", "#### 跳级", "### 小节", "#### 细节"))).toEqual([
      "h4:1.1.1 提前出现", "h2:2 正文", "h4:2.1.1 跳级", "h3:2.2 小节", "h4:2.2.1 细节",
    ]);
    expect(headings(doc("### 只有三级", "### 另一个"))).toEqual(["h3:1 只有三级", "h3:2 另一个"]);
  });

  test("ignores code, quotes, lists and empty headings", () => {
    const source = doc(
      ["~~~md", "# 代码中的标题", "## 代码", "~~~"].join("\n"),
      "> # 引用标题", "- ## 列表标题", "##", "    # 缩进代码", "## 正文一", "## 正文二",
    );
    expect(headings(source)).toEqual([
      "h1:引用标题", "h2:列表标题", "h2:", "h2:1 正文一", "h2:2 正文二",
    ]);
  });

  test("preserves manually numbered headings and counts them in sequence", () => {
    const manual = ["一、背景", "（一）细节", "1. 方法", "1.1 实现", "2、结果", "第三章 讨论", "(3) 备注"];
    const source = doc(...manual.map(title => "## " + title), "## 总结", "## 2026 年回顾", "## 一个人的旅行");
    expect(headings(source, chinese)).toEqual([
      ...manual.map(title => "h2:" + title),
      "h2:八、总结", "h2:九、2026 年回顾", "h2:十、一个人的旅行",
    ]);
    expect(headings("## **一、** 加粗编号", chinese)[0]).toMatch(/^h2:<strong style="[^"]*">一、<\/strong> 加粗编号$/);
  });

  test("keeps inline formatting, links and escaping, and resets between renders", () => {
    const html = renderArticle(doc("## **重点** <script> [资料](https://example.org)", "## 下一节"), undefined, numeric);
    expect(html).toMatch(/<h2 style="[^"]*">1 <strong style="[^"]*">重点<\/strong> &lt;script&gt; 资料<sup/);
    expect(html).toContain("参考链接");
    expect(html).not.toContain("<script>");
    expect(headings("## 新文章")).toEqual(["h2:1 新文章"]);
    expect(headings("## 新文章", defaultTypography)).toEqual(["h2:新文章"]);
  });

  test("converts Chinese numerals", () => {
    const values: [number, string][] = [
      [1, "一"], [9, "九"], [10, "十"], [11, "十一"], [20, "二十"], [21, "二十一"],
      [100, "一百"], [101, "一百零一"], [110, "一百一十"], [1001, "一千零一"],
      [1010, "一千零一十"], [1100, "一千一百"], [10000, "10000"],
    ];
    for (const [n, expected] of values) expect(toChineseNumber(n)).toBe(expected);
  });

  test("persists settings, accepts old settings and rejects invalid values", () => {
    expect(decodeTypography(encodeTypography(chinese)).headingNumbers).toBe("chinese");
    expect(decodeTypography(encodeTypography(numeric)).headingNumbers).toBe("numeric");
    expect(decodeTypography('{"version":1,"fontSize":15,"lineHeight":2,"indent":true}'))
      .toEqual({ fontSize: 15, lineHeight: 2, indent: true, headingNumbers: "off" });
    expect(decodeTypography('{"version":1,"fontSize":16,"headingNumbers":"roman"}'))
      .toEqual({ ...defaultTypography, fontSize: 16 });
    expect(isDefaultTypography(chinese)).toBe(false);
    expect(isDefaultTypography(defaultTypography)).toBe(true);
    expect(renderArticle(article, undefined, { ...defaultTypography, headingNumbers: "bad" } as never))
      .toBe(renderArticle(article));
  });
});
