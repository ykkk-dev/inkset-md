"use client";

import { useEffect, useRef, type RefObject } from "react";
import { isOutside } from "../lib/dismiss";

/**
 * 面板打开时，点击面板外部或焦点移到面板外部（如按 Tab 离开）即关闭。
 * 插入、历史、排版、整理四个弹出面板共用，保证关闭行为一致。
 */
export function useDismiss(open: boolean, root: RefObject<HTMLElement | null>, onDismiss: () => void) {
  const callback = useRef(onDismiss);
  callback.current = onDismiss;

  useEffect(() => {
    if (!open) return;
    function onOutside(event: Event) {
      if (isOutside(root.current, event.target)) callback.current();
    }
    document.addEventListener("pointerdown", onOutside);
    document.addEventListener("focusin", onOutside);
    return () => {
      document.removeEventListener("pointerdown", onOutside);
      document.removeEventListener("focusin", onOutside);
    };
  }, [open, root]);
}
