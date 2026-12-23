"use client";

import { useEffect, useRef, useState } from "react";
import {
  decodeTypography, defaultTypography, encodeTypography, normalizeTypography, typographyKey, type Typography,
} from "../lib/typography";

/** 正文排版设置单独存放在 localStorage，并在其他标签页修改时同步。 */
export function useTypography() {
  const [typography, setTypography] = useState<Typography>(defaultTypography);
  const latest = useRef(typography);
  latest.current = typography;

  useEffect(() => {
    try {
      const saved = decodeTypography(localStorage.getItem(typographyKey));
      latest.current = saved;
      setTypography(saved);
    } catch {
      // 本地存储不可用时使用默认排版
    }
    function sync(event: StorageEvent) {
      if (event.key !== typographyKey && event.key !== null) return;
      const saved = decodeTypography(event.newValue);
      latest.current = saved;
      setTypography(saved);
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  function updateTypography(patch: Partial<Typography>) {
    const next = normalizeTypography({ ...latest.current, ...patch });
    latest.current = next;
    setTypography(next);
    try {
      localStorage.setItem(typographyKey, encodeTypography(next));
    } catch {
      // 写入失败时本次设置仍然生效，只是不会保存
    }
  }

  return { typography, updateTypography };
}
