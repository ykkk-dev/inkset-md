import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { isOutside } from "../lib/dismiss";

const inside = { id: "inside" } as unknown as Node;
const outside = { id: "outside" } as unknown as Node;
const root = { contains: (node: Node | null) => node === inside };

test("面板内部的目标不算外部", () => {
  expect(isOutside(root, inside as unknown as EventTarget)).toBe(false);
});

test("面板外部的目标与空目标视为外部", () => {
  expect(isOutside(root, outside as unknown as EventTarget)).toBe(true);
  expect(isOutside(root, null)).toBe(true);
});

test("根节点未挂载时不关闭", () => {
  expect(isOutside(null, outside as unknown as EventTarget)).toBe(false);
  expect(isOutside(undefined, null)).toBe(false);
});

test("四个弹出面板都通过 useDismiss 处理外部点击与焦点移出", () => {
  for (const name of ["InsertMenu", "HistoryMenu", "TypographySettings", "TidyMenu"]) {
    const source = readFileSync(join(import.meta.dir, "..", "components", name + ".tsx"), "utf8");
    expect(source).toContain("useDismiss(open, root");
    expect(source).not.toContain('addEventListener("pointerdown"');
  }
});
