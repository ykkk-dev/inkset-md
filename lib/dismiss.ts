/** 弹出面板的外部点击 / 焦点移出判断：目标不在面板根节点内即视为“外部”。 */
export type Container = { contains(node: Node | null): boolean };

export function isOutside(root: Container | null | undefined, target: EventTarget | null): boolean {
  if (!root) return false; // 根节点尚未挂载时不关闭，避免刚打开就被关掉
  if (!target) return true;
  return !root.contains(target as Node);
}
