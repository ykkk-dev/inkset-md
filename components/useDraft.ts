import { useEffect, useState } from "react";
import { decodeDraft, encodeDraft, initialDraft, storageKey, type Draft } from "../lib/draft";

export function useDraft() {
  const [draft, setDraft] = useState(initialDraft);
  const [status, setStatus] = useState("本地草稿");

  useEffect(() => {
    try {
      const saved = decodeDraft(localStorage.getItem(storageKey));
      if (saved) {
        setDraft(saved);
        setStatus("草稿已保存");
      }
    } catch {
      setStatus("本地存储不可用");
    }
    function sync(event: StorageEvent) {
      if (event.key !== storageKey && event.key !== null) return;
      const saved = decodeDraft(event.newValue);
      setDraft(saved ?? initialDraft);
      setStatus(saved ? "草稿已保存" : "本地草稿");
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  function update(patch: Partial<Draft>) {
    const next = { ...draft, ...patch };
    setDraft(next);
    try {
      localStorage.setItem(storageKey, encodeDraft(next));
      setStatus("草稿已保存");
    } catch {
      setStatus("草稿未保存");
    }
  }
  return { draft, update, status };
}
