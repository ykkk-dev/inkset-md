import { describe, expect, test } from "bun:test";
import { decodeTidyOptions, defaultTidyOptions, encodeTidyOptions, spaceLine, tidyMarkdown } from "../lib/tidy";

describe("spaceLine", () => {
  test("中文与英文、数字之间双向补空格", () => {
    expect(spaceLine("用React写了3个组件")).toEqual({ text: "用 React 写了 3 个组件", spaces: 4 });
    expect(spaceLine("iPhone15发布").text).toBe("iPhone15 发布");
  });

  test("已有空格、标点相邻与纯英文不变", () => {
    expect(spaceLine("用 React 写，Vue也行").text).toBe("用 React 写，Vue 也行");
    expect(spaceLine("hello world 123").spaces).toBe(0);
    expect(spaceLine("中文（English）").spaces).toBe(0);
  });

  test("行内代码、链接地址、自动链接与 HTML 标签内部原样保留", () => {
    expect(spaceLine("运行`npm i包`即可").text).toBe("运行`npm i包`即可");
    expect(spaceLine("见[文档A](https://x.com/中文a)说明").text).toBe("见[文档 A](https://x.com/中文a)说明");
    expect(spaceLine("<https://a.com/页面1>和<span title=\"中a\">B中</span>").text)
      .toBe("<https://a.com/页面1>和<span title=\"中a\">B 中</span>");
  });
});

describe("tidyMarkdown", () => {
  test("合并连续空行，去掉文首空行，文末统一一个换行", () => {
    expect(tidyMarkdown("\n\n# 标题\n\n\n\n正文\n \t\n\n段落\n\n\n")).toEqual({
      text: "# 标题\n\n正文\n\n段落\n", blankLines: 7, spaces: 0,
    });
  });

  test("围栏代码块内的空行与文字原样保留", () => {
    const code = "```js\nconst a中b = 1\n\n\nlog(a中b)\n```";
    expect(tidyMarkdown("说明Code\n\n" + code + "\n").text).toBe("说明 Code\n\n" + code + "\n");
    expect(tidyMarkdown("~~~~\n\n\n中a\n```\n~~~~\n\n\n中b").text).toBe("~~~~\n\n\n中a\n```\n~~~~\n\n中 b\n");
  });

  test("未闭合的代码块保持原样，不补结尾换行", () => {
    expect(tidyMarkdown("段落\n\n```\n中a\n\n\n").text).toBe("段落\n\n```\n中a\n\n\n");
  });

  test("统一 CRLF 换行，已整齐的文本不变，空文本返回空", () => {
    expect(tidyMarkdown("中文\r\n\r\n\r\nEnglish 内容\r\n").text).toBe("中文\n\nEnglish 内容\n");
    const clean = "# 标题\n\n用 React 写了 3 个组件。\n";
    expect(tidyMarkdown(clean)).toEqual({ text: clean, blankLines: 0, spaces: 0 });
    expect(tidyMarkdown("  \n\n").text).toBe("");
  });
});

describe("整理细分开关", () => {
  const messy = "\n\n用React写\n\n\n\n中a\r\n\n";

  test("关闭空行合并时只补空格，空行原样保留（仅统一换行符）", () => {
    expect(tidyMarkdown(messy, { blankLines: false, spacing: true })).toEqual({
      text: "\n\n用 React 写\n\n\n\n中 a\n\n", blankLines: 0, spaces: 3,
    });
  });

  test("关闭补空格时只合并空行，中英文之间不加空格", () => {
    expect(tidyMarkdown(messy, { blankLines: true, spacing: false })).toEqual({
      text: "用React写\n\n中a\n", blankLines: 5, spaces: 0,
    });
  });

  test("两项都关闭时只规范换行符", () => {
    expect(tidyMarkdown(messy, { blankLines: false, spacing: false }).text).toBe(messy.replace(/\r\n/g, "\n"));
  });

  test("设置读写：缺失、损坏或非法的项回退默认", () => {
    expect(decodeTidyOptions(null)).toEqual(defaultTidyOptions);
    expect(decodeTidyOptions("{坏的")).toEqual(defaultTidyOptions);
    expect(decodeTidyOptions('{"blankLines":false,"spacing":"no"}')).toEqual({ blankLines: false, spacing: true });
    const options = { blankLines: true, spacing: false };
    expect(decodeTidyOptions(encodeTidyOptions(options))).toEqual(options);
  });
});
