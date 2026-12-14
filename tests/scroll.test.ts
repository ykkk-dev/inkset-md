import { describe, expect, test } from "bun:test";
import { scrollRatio, scrollTopFor } from "../lib/scroll";

describe("scrollRatio", () => {
  test("按可滚动距离计算比例", () => {
    expect(scrollRatio(0, 1000, 400)).toBe(0);
    expect(scrollRatio(300, 1000, 400)).toBe(.5);
    expect(scrollRatio(600, 1000, 400)).toBe(1);
  });

  test("内容不足一屏或越界时夹在 0 到 1 之间", () => {
    expect(scrollRatio(50, 300, 400)).toBe(0);
    expect(scrollRatio(0, 0, 0)).toBe(0);
    expect(scrollRatio(-20, 1000, 400)).toBe(0);
    expect(scrollRatio(900, 1000, 400)).toBe(1);
  });
});

describe("scrollTopFor", () => {
  test("把比例换算成预览区的滚动位置", () => {
    expect(scrollTopFor(0, 2400, 600)).toBe(0);
    expect(scrollTopFor(.5, 2400, 600)).toBe(900);
    expect(scrollTopFor(1, 2400, 600)).toBe(1800);
  });

  test("预览不足一屏或比例异常时不滚动出界", () => {
    expect(scrollTopFor(.7, 500, 600)).toBe(0);
    expect(scrollTopFor(NaN, 2400, 600)).toBe(0);
    expect(scrollTopFor(3, 2400, 600)).toBe(1800);
  });
});
