import { describe, expect, test } from "bun:test";
import { matchShortcut, type ShortcutEvent } from "../lib/shortcuts";

function key(overrides: Partial<ShortcutEvent> & { key: string }): ShortcutEvent {
  return {
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    altKey: false,
    isComposing: false,
    ...overrides,
  };
}

describe("matchShortcut", () => {
  test("Ctrl/Cmd + S 触发保存", () => {
    expect(matchShortcut(key({ key: "s", ctrlKey: true }))).toBe("save");
    expect(matchShortcut(key({ key: "S", metaKey: true }))).toBe("save");
  });

  test("Ctrl/Cmd + Shift + C 触发复制", () => {
    expect(matchShortcut(key({ key: "C", ctrlKey: true, shiftKey: true }))).toBe("copy");
    expect(matchShortcut(key({ key: "c", metaKey: true, shiftKey: true }))).toBe("copy");
  });

  test("普通复制、另存为与其他组合键不拦截", () => {
    expect(matchShortcut(key({ key: "c", ctrlKey: true }))).toBeNull();
    expect(matchShortcut(key({ key: "c", metaKey: true }))).toBeNull();
    expect(matchShortcut(key({ key: "s", ctrlKey: true, shiftKey: true }))).toBeNull();
    expect(matchShortcut(key({ key: "s" }))).toBeNull();
    expect(matchShortcut(key({ key: "C", shiftKey: true }))).toBeNull();
    expect(matchShortcut(key({ key: "s", ctrlKey: true, altKey: true }))).toBeNull();
    expect(matchShortcut(key({ key: "c", metaKey: true, shiftKey: true, altKey: true }))).toBeNull();
    expect(matchShortcut(key({ key: "s", ctrlKey: true, metaKey: true }))).toBeNull();
  });

  test("输入法组合输入期间不触发快捷键", () => {
    expect(matchShortcut(key({ key: "s", metaKey: true, isComposing: true }))).toBeNull();
    expect(matchShortcut(key({ key: "C", ctrlKey: true, shiftKey: true, isComposing: true }))).toBeNull();
  });
});
