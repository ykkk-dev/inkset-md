import { useEffect, useRef, useState } from "react";
import { debounce } from "../lib/debounce";
import { decodeDraft, encodeDraft, initialDraft, storageKey, type Draft } from "../lib/draft";

/** 输入停顿多久后写入 localStorage；离开页面时会立即补写。 */
const saveDelay = 400;

export function useDraft() {
  const [draft, setDraft] = useState(initialDraft);
  const [status, setStatus] = useState("本地草稿");
  const latest = useRef(draft);
  latest.current = draft;
  const save = useRef(debounce((next: Draft) => {
    try {
      localStorage.setItem(storageKey, encodeDraft(next));
      setStatus("草稿已保存");
    } catch {
      setStatus("草稿未保存");
    }
  }, saveDelay)).current;

  useEffect(() => {
    try {
      const saved = decodeDraft(localStorage.getItem(storageKey));
      if (saved) {
        latest.current = saved;
        setDraft(saved);
        setStatus("草稿已保存");
      }
    } catch {
      setStatus("本地存储不可用");
    }
    function sync(event: StorageEvent) {
      if (event.key !== storageKey && event.key !== null) return;
      save.cancel();
      const saved = decodeDraft(event.newValue);
      const next = saved ?? initialDraft;
      latest.current = next;
      setDraft(next);
      setStatus(saved ? "草稿已保存" : "本地草稿");
    }
    function flush() {
      save.flush();
    }
    function hidden() {
      if (document.visibilityState === "hidden") save.flush();
    }
    window.addEventListener("storage", sync);
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      save.flush();
      window.removeEventListener("storage", sync);
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, [save]);

  function update(patch: Partial<Draft>) {
    const next = { ...latest.current, ...patch };
    latest.current = next;
    setDraft(next);
    setStatus("保存中…");
    save(next);
    if (!("source" in patch)) save.flush();
  }

  function saveNow() {
    save.cancel();
    try {
      localStorage.setItem(storageKey, encodeDraft(latest.current));
      setStatus("草稿已保存");
      return true;
    } catch {
      setStatus("草稿未保存");
      return false;
    }
  }

  return { draft, update, saveNow, status };
}
