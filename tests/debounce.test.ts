import { describe, expect, test } from "bun:test";
import { debounce } from "../lib/debounce";

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

describe("debounce", () => {
  test("连续调用只在停顿后执行最后一次", async () => {
    const calls: string[] = [];
    const save = debounce((text: string) => calls.push(text), 20);
    save("a");
    save("ab");
    save("abc");
    expect(calls).toEqual([]);
    expect(save.pending()).toBe(true);
    await sleep(40);
    expect(calls).toEqual(["abc"]);
    expect(save.pending()).toBe(false);
  });

  test("flush 立即执行待处理的调用，且不会重复执行", async () => {
    const calls: number[] = [];
    const save = debounce((n: number) => calls.push(n), 20);
    save.flush();
    expect(calls).toEqual([]);
    save(1);
    save.flush();
    expect(calls).toEqual([1]);
    await sleep(40);
    expect(calls).toEqual([1]);
  });

  test("cancel 丢弃待处理的调用", async () => {
    const calls: number[] = [];
    const save = debounce((n: number) => calls.push(n), 10);
    save(1);
    save.cancel();
    await sleep(30);
    expect(calls).toEqual([]);
    expect(save.pending()).toBe(false);
  });
});
