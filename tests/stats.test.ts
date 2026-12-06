import { expect, test } from "bun:test";
import { articleStats } from "../lib/stats";

test("an empty draft has no words and no reading time", () => {
  expect(articleStats("  \n\n ")).toEqual({ words: 0, minutes: 0 });
});
test("markdown markers and link targets are not counted", () => {
  const source = "# 标题\n\n> **春天**来了，见[官网](https://example.com/a-b)。\n\n- 一\n1. 二";
  expect(articleStats(source).words).toBe(2 + 3 + 2 + 2 + 1 + 1);
});
test("latin text counts by word alongside chinese characters", () => {
  expect(articleStats("使用 Next.js 和 React 19 排版").words).toBe(2 + 1 + 1 + 1 + 1 + 2);
  expect(articleStats("it's a well-known tool").words).toBe(4);
});
test("table separators and image urls are skipped", () => {
  const source = "| 名称 | 数量 |\n| :--- | ---: |\n| 木梳 | 2 |\n\n![封面](cover.png)";
  expect(articleStats(source).words).toBe(2 + 2 + 2 + 1 + 2);
});
test("reading time rounds up at about 400 characters per minute", () => {
  expect(articleStats("字").minutes).toBe(1);
  expect(articleStats("字".repeat(400)).minutes).toBe(1);
  expect(articleStats("字".repeat(401)).minutes).toBe(2);
  expect(articleStats("word ".repeat(300)).minutes).toBe(2);
});
