import { describe, expect, test } from "bun:test";
import { gutterWidth, lineAtOffset } from "../lib/gutter";

describe("lineAtOffset", () => {
  test("按换行符计算光标所在行", () => {
    const text = "# 标题\n\n正文第一段\n第二段";
    expect(lineAtOffset(text, 0)).toBe(1);
    expect(lineAtOffset(text, 4)).toBe(1);
    expect(lineAtOffset(text, 5)).toBe(2);
    expect(lineAtOffset(text, 6)).toBe(3);
    expect(lineAtOffset(text, text.length)).toBe(4);
  });

  test("越界偏移量被夹在文本范围内", () => {
    expect(lineAtOffset("a\nb", -3)).toBe(1);
    expect(lineAtOffset("a\nb", 99)).toBe(2);
  });
});

describe("gutterWidth", () => {
  test("两位数以内宽度固定，超过后随位数加宽", () => {
    expect(gutterWidth(0)).toBe(gutterWidth(1));
    expect(gutterWidth(9)).toBe(gutterWidth(99));
    expect(gutterWidth(100)).toBeGreaterThan(gutterWidth(99));
    expect(gutterWidth(1000)).toBeGreaterThan(gutterWidth(999));
  });
});
