export type ShortcutAction = "save" | "copy";

export type ShortcutEvent = {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
  isComposing?: boolean;
};

/**
 * 识别工作台快捷键：
 * - Ctrl/Cmd + S：立即保存草稿并提示
 * - Ctrl/Cmd + Shift + C：复制排版结果到公众号
 */
export function matchShortcut(event: ShortcutEvent): ShortcutAction | null {
  if (event.isComposing || event.altKey) return null;
  if (event.ctrlKey === event.metaKey) return null;
  const key = event.key.toLowerCase();
  if (key === "s" && !event.shiftKey) return "save";
  if (key === "c" && event.shiftKey) return "copy";
  return null;
}
