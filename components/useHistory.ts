"use client";

import { useEffect, useRef, useState } from "react";
import {
  AUTO_SNAPSHOT_INTERVAL, autoSnapshotDue, autoSnapshotWait, captureSnapshot, clearHistory, deleteSnapshot,
  historyKey, readHistory, type Snapshot, type SnapshotReason,
} from "../lib/history";

/** 输入停顿多久后检查是否需要自动记录版本。 */
const autoDelay = 1500;

export type HistoryOutcome = { ok: boolean; message: string };

/**
 * 草稿历史版本：保存在独立的 localStorage 键中，并在其他标签页修改时同步。
 * 输入停顿后，若内容与最近一份版本不同且距上一份已满 5 分钟，会自动记录一份。
 */
export function useHistory(source: string) {
  const [snapshots, setSnapshots] = useState<Snapshot[]>([]);
  const latest = useRef(snapshots);
  latest.current = snapshots;
  const sourceRef = useRef(source);
  sourceRef.current = source;
  const edited = useRef(false);
  const autoTimer = useRef<number | undefined>(undefined);

  function refresh() {
    const saved = readHistory(localStorage);
    latest.current = saved;
    setSnapshots(saved);
    return saved;
  }

  function scheduleAuto(delay: number) {
    window.clearTimeout(autoTimer.current);
    autoTimer.current = window.setTimeout(runAuto, delay);
  }

  function runAuto() {
    autoTimer.current = undefined;
    if (!edited.current) return;
    const current = sourceRef.current;
    const saved = readHistory(localStorage);
    if (!current.trim() || saved[0]?.source === current) return;
    const now = Date.now();
    if (!autoSnapshotDue(saved, now, AUTO_SNAPSHOT_INTERVAL)) {
      // 间隔未满：等到满 5 分钟后再用届时的最新内容记录
      scheduleAuto(autoSnapshotWait(saved, now, AUTO_SNAPSHOT_INTERVAL) + 50);
      return;
    }
    const result = captureSnapshot(localStorage, current, "auto", now);
    latest.current = result.snapshots;
    setSnapshots(result.snapshots);
  }

  useEffect(() => {
    try {
      refresh();
    } catch {
      // 本地存储不可用时历史版本为空
    }
    function sync(event: StorageEvent) {
      if (event.key !== historyKey && event.key !== null) return;
      try {
        refresh();
      } catch {
        // 忽略读取失败
      }
    }
    window.addEventListener("storage", sync);
    return () => {
      window.clearTimeout(autoTimer.current);
      window.removeEventListener("storage", sync);
    };
  }, []);

  // 只在用户编辑过之后才安排自动记录，避免打开页面或载入草稿时记录示例文稿
  const previous = useRef(source);
  useEffect(() => {
    if (previous.current === source) return;
    previous.current = source;
    if (!edited.current) return;
    scheduleAuto(autoDelay);
  }, [source]);

  function markEdited() {
    edited.current = true;
  }

  function capture(text: string, reason: SnapshotReason): { added: boolean; stored: boolean } {
    try {
      const result = captureSnapshot(localStorage, text, reason);
      latest.current = result.snapshots;
      setSnapshots(result.snapshots);
      return { added: result.added !== null, stored: result.stored };
    } catch {
      return { added: false, stored: false };
    }
  }

  function saveVersion(): HistoryOutcome {
    const current = sourceRef.current;
    if (!current.trim()) return { ok: false, message: "内容为空，未保存版本" };
    try {
      if (readHistory(localStorage)[0]?.source === current) return { ok: true, message: "当前内容与最近一份版本相同" };
    } catch {
      return { ok: false, message: "保存版本失败，本地存储不可用" };
    }
    const result = capture(current, "manual");
    if (!result.stored) return { ok: false, message: "保存版本失败，本地存储空间不足或不可用" };
    return { ok: true, message: "已保存当前版本" };
  }

  /** 恢复前先把当前内容记为一份版本，避免覆盖后找不回。 */
  function prepareRestore(snapshot: Snapshot): HistoryOutcome {
    const current = sourceRef.current;
    if (current === snapshot.source) return { ok: false, message: "当前内容已是该版本" };
    if (current.trim()) {
      const result = capture(current, "restore");
      if (!result.stored) return { ok: true, message: "已恢复历史版本（当前内容未能记入历史）" };
    }
    return { ok: true, message: "已恢复历史版本" };
  }

  function remove(id: string): HistoryOutcome {
    try {
      const result = deleteSnapshot(localStorage, id);
      latest.current = result.snapshots;
      setSnapshots(result.snapshots);
      return result.stored ? { ok: true, message: "已删除该版本" } : { ok: false, message: "删除失败，本地存储不可用" };
    } catch {
      return { ok: false, message: "删除失败，本地存储不可用" };
    }
  }

  function clear(): HistoryOutcome {
    try {
      const stored = clearHistory(localStorage);
      if (!stored) return { ok: false, message: "清空失败，本地存储不可用" };
      latest.current = [];
      setSnapshots([]);
      return { ok: true, message: "已清空历史版本" };
    } catch {
      return { ok: false, message: "清空失败，本地存储不可用" };
    }
  }

  /** 打开面板时重新读取，确保显示其他标签页记录的版本。 */
  function reload() {
    try {
      refresh();
    } catch {
      // 忽略读取失败
    }
  }

  return { snapshots, markEdited, capture, saveVersion, prepareRestore, remove, clear, reload };
}
