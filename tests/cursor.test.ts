import { describe, expect, test } from "bun:test";
import { cursorState } from "../lib/cursor";

describe("cursorState", () => {
  test("空文本与文首返回第 1 行第 1 列且无选区", () => {
    expect(cursorState("", 0, 0)).toEqual({ line: 1, column: 1, selectedWords: 0, selectedChars: 0 });
    expect(cursorState("# 标题\n正文", 0, 0)).toEqual({ line: 1, column: 1, selectedWords: 0, selectedChars: 0 });
  });

  test("按换行与码点计算光标所在行与列", () => {
    const text = "你好😀a\n第二行";
    // "你"(1) "好"(2) "😀"(UTF-16 长度 2，码点 1) "a"(1)
    expect(cursorState(text, 2)).toEqual({ line: 1, column: 3, selectedWords: 0, selectedChars: 0 });
    expect(cursorState(text, 4)).toEqual({ line: 1, column: 4, selectedWords: 0, selectedChars: 0 });
    expect(cursorState(text, 5)).toEqual({ line: 1, column: 5, selectedWords: 0, selectedChars: 0 });
    expect(cursorState(text, 6)).toEqual({ line: 2, column: 1, selectedWords: 0, selectedChars: 0 });
    expect(cursorState(text, text.length)).toEqual({ line: 2, column: 4, selectedWords: 0, selectedChars: 0 });
  });

  test("按选区方向确定活动光标，并统计选中字数与字符数", () => {
    const text = "# 标题\n这是 **重点** hello world";
    const start = text.indexOf("**重点**");
    const end = text.length;
    const forward = cursorState(text, start, end, "forward");
    expect(forward).toEqual({ line: 2, column: 22, selectedWords: 4, selectedChars: 18 });

    const backward = cursorState(text, start, end, "backward");
    expect(backward).toEqual({ line: 2, column: 4, selectedWords: 4, selectedChars: 18 });
  });

  test("仅选中符号或空白时字数为 0，仍返回字符数", () => {
    const text = "a\n---\nb";
    expect(cursorState(text, 2, 5)).toEqual({ line: 2, column: 4, selectedWords: 0, selectedChars: 3 });
  });

  test("越界或倒序偏移量自动规范化", () => {
    expect(cursorState("ab\ncd", -5, -1)).toEqual({ line: 1, column: 1, selectedWords: 0, selectedChars: 0 });
    expect(cursorState("ab\ncd", 99, 99)).toEqual({ line: 2, column: 3, selectedWords: 0, selectedChars: 0 });
    expect(cursorState("ab\ncd", 5, 3)).toEqual({ line: 2, column: 3, selectedWords: 1, selectedChars: 2 });
  });
});
