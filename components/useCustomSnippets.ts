"use client";

import { useEffect, useRef, useState } from "react";
import {
  addCustomSnippet, customSnippetsKey, decodeCustomSnippets, encodeCustomSnippets, removeCustomSnippet,
  type AddResult, type CustomSnippet,
} from "../lib/custom-snippets";

const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/** 自定义片段存放在独立的 localStorage 键里，并在其他标签页修改时同步。 */
export function useCustomSnippets() {
  const [customs, setCustoms] = useState<CustomSnippet[]>([]);
  const latest = useRef(customs);
  latest.current = customs;

  useEffect(() => {
    try {
      const saved = decodeCustomSnippets(localStorage.getItem(customSnippetsKey));
      latest.current = saved;
      setCustoms(saved);
    } catch {
      // 本地存储不可用时没有自定义片段
    }
    function sync(event: StorageEvent) {
      if (event.key !== customSnippetsKey && event.key !== null) return;
      const saved = decodeCustomSnippets(event.newValue);
      latest.current = saved;
      setCustoms(saved);
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  /** 返回是否写入了本地存储；写入失败时片段仅在本次打开期间可用。 */
  function commit(next: CustomSnippet[]): boolean {
    latest.current = next;
    setCustoms(next);
    try {
      localStorage.setItem(customSnippetsKey, encodeCustomSnippets(next));
      return true;
    } catch {
      return false;
    }
  }

  function addSnippet(label: string, markdown: string): AddResult & { stored?: boolean } {
    const result = addCustomSnippet(latest.current, label, markdown, newId());
    if (!result.ok) return result;
    return { ...result, stored: commit(result.list) };
  }

  function removeSnippet(id: string) {
    commit(removeCustomSnippet(latest.current, id));
  }

  return { customs, addSnippet, removeSnippet };
}
