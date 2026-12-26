// 草稿历史版本：在独立的 localStorage 键中保留最近若干份快照，便于找回误删或被覆盖的内容。
import { articleStats } from "./stats";

export const historyKey = "md-wechat:history:v1";
/** 最多保留的历史版本数，超出时丢弃最旧的一份。 */
export const HISTORY_LIMIT = 15;
/** 自动快照的最小间隔：输入停顿后若距上一份版本不足 5 分钟，则不记录。 */
export const AUTO_SNAPSHOT_INTERVAL = 5 * 60 * 1000;
const TITLE_LENGTH = 40;

export const snapshotReasons = ["manual", "save", "auto", "import", "restore"] as const;
export type SnapshotReason = (typeof snapshotReasons)[number];

export type Snapshot = {
  id: string;
  /** 记录时间（毫秒时间戳）。 */
  savedAt: number;
  source: string;
  reason: SnapshotReason;
};

export const reasonLabels: Record<SnapshotReason, string> = {
  manual: "手动保存",
  save: "快捷键保存",
  auto: "自动记录",
  import: "导入前",
  restore: "恢复前",
};

export type HistoryStorage = Pick<Storage, "getItem" | "setItem">;

export type CaptureResult = {
  snapshots: Snapshot[];
  /** 新记录的版本；内容为空、与最近一份相同时为 null。 */
  added: Snapshot | null;
  /** 是否成功写入本地存储。 */
  stored: boolean;
};

function isReason(value: unknown): value is SnapshotReason {
  return typeof value === "string" && (snapshotReasons as readonly string[]).includes(value);
}

function validSnapshot(value: unknown): Snapshot | null {
  if (!value || typeof value !== "object") return null;
  const data = value as Record<string, unknown>;
  if (typeof data.id !== "string" || !data.id) return null;
  if (typeof data.savedAt !== "number" || !Number.isFinite(data.savedAt) || data.savedAt < 0) return null;
  if (typeof data.source !== "string" || !data.source.trim()) return null;
  return { id: data.id, savedAt: data.savedAt, source: data.source, reason: isReason(data.reason) ? data.reason : "manual" };
}

/** 按时间从新到旧排列，去掉重复 id，并截断到上限。 */
export function normalizeSnapshots(list: Snapshot[], limit = HISTORY_LIMIT): Snapshot[] {
  const seen = new Set<string>();
  return [...list]
    .sort((a, b) => b.savedAt - a.savedAt)
    .filter(item => (seen.has(item.id) ? false : (seen.add(item.id), true)))
    .slice(0, Math.max(0, limit));
}

/** 解析历史版本；整体损坏时返回空列表，单条损坏时只忽略该条。 */
export function decodeHistory(raw: string | null): Snapshot[] {
  if (!raw) return [];
  try {
    const data = JSON.parse(raw);
    if (data?.version !== 1 || !Array.isArray(data.snapshots)) return [];
    const list: Snapshot[] = [];
    for (const item of data.snapshots) {
      const snapshot = validSnapshot(item);
      if (snapshot) list.push(snapshot);
    }
    return normalizeSnapshots(list);
  } catch {
    return [];
  }
}

export function encodeHistory(snapshots: Snapshot[]): string {
  return JSON.stringify({ version: 1, snapshots: normalizeSnapshots(snapshots) });
}

export function readHistory(storage: HistoryStorage): Snapshot[] {
  try {
    return decodeHistory(storage.getItem(historyKey));
  } catch {
    return [];
  }
}

/**
 * 写入历史版本。空间不足时依次丢弃最旧的版本重试，尽量保住较新的内容；
 * 全部失败时返回 false，不抛出异常。
 */
export function writeHistory(storage: HistoryStorage, snapshots: Snapshot[]): boolean {
  let list = normalizeSnapshots(snapshots);
  if (list.length === 0) {
    try {
      storage.setItem(historyKey, encodeHistory(list));
      return true;
    } catch {
      return false;
    }
  }
  // 空间不足时丢弃最旧的版本重试；宁可写入失败，也不把已有历史覆盖成空列表
  while (list.length > 0) {
    try {
      storage.setItem(historyKey, encodeHistory(list));
      return true;
    } catch {
      list = list.slice(0, -1);
    }
  }
  return false;
}

function newId(now: number): string {
  return now.toString(36) + "-" + Math.random().toString(36).slice(2, 8);
}

/** 在列表最前面加入一份快照；空白内容或与最近一份内容相同则不加入。 */
export function addSnapshot(
  snapshots: Snapshot[],
  source: string,
  reason: SnapshotReason,
  now = Date.now(),
  id = newId(now),
): { snapshots: Snapshot[]; added: Snapshot | null } {
  const current = normalizeSnapshots(snapshots);
  if (!source.trim() || current[0]?.source === source) return { snapshots: current, added: null };
  const added: Snapshot = { id, savedAt: now, source, reason };
  return { snapshots: normalizeSnapshots([added, ...current]), added };
}

/** 读取最新历史、加入快照并写回，避免覆盖其他标签页刚记录的版本。 */
export function captureSnapshot(
  storage: HistoryStorage,
  source: string,
  reason: SnapshotReason,
  now = Date.now(),
): CaptureResult {
  const { snapshots, added } = addSnapshot(readHistory(storage), source, reason, now);
  if (!added) return { snapshots, added: null, stored: true };
  const stored = writeHistory(storage, snapshots);
  // 以实际写入的内容为准（空间不足时可能丢弃了最旧的版本，或整体写入失败）
  return { snapshots: readHistory(storage), added, stored };
}

export function removeSnapshot(snapshots: Snapshot[], id: string): Snapshot[] {
  return snapshots.filter(item => item.id !== id);
}

export function deleteSnapshot(storage: HistoryStorage, id: string): { snapshots: Snapshot[]; stored: boolean } {
  const snapshots = removeSnapshot(readHistory(storage), id);
  const stored = writeHistory(storage, snapshots);
  return { snapshots: stored ? snapshots : readHistory(storage), stored };
}

export function clearHistory(storage: HistoryStorage): boolean {
  return writeHistory(storage, []);
}

/** 距上一份版本是否已满自动记录间隔（列表为空时视为已满）。 */
export function autoSnapshotDue(snapshots: Snapshot[], now = Date.now(), interval = AUTO_SNAPSHOT_INTERVAL): boolean {
  const latest = normalizeSnapshots(snapshots)[0];
  return !latest || now - latest.savedAt >= interval;
}

/** 距下一次允许自动记录还需等待的毫秒数。 */
export function autoSnapshotWait(snapshots: Snapshot[], now = Date.now(), interval = AUTO_SNAPSHOT_INTERVAL): number {
  const latest = normalizeSnapshots(snapshots)[0];
  return latest ? Math.max(0, latest.savedAt + interval - now) : 0;
}

function cleanInline(text: string): string {
  return text
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_`~]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** 版本标题：优先取第一个标题，否则取第一行非空内容，去掉 Markdown 标记并截短。 */
export function snapshotTitle(source: string): string {
  const lines = source.split(/\r?\n/);
  const heading = lines.find(line => /^\s{0,3}#{1,6}(?:\s+|$)/.test(line) && cleanInline(line.replace(/^\s{0,3}#{1,6}\s*/, "").replace(/\s+#+\s*$/, "")));
  const strip = (line: string) => line
    .replace(/^\s{0,3}#{1,6}(?:\s+|$)/, "")
    .replace(/\s+#+\s*$/, "")
    .replace(/^\s*(?:>\s*)+/, "")
    .replace(/^\s*(?:[-*+]|\d+[.)])\s+/, "");
  const line = heading ?? lines.find(item => cleanInline(strip(item))) ?? "";
  const text = cleanInline(strip(line));
  if (!text) return "未命名草稿";
  const chars = Array.from(text);
  return chars.length > TITLE_LENGTH ? chars.slice(0, TITLE_LENGTH).join("") + "…" : text;
}

export function snapshotWords(source: string): number {
  return articleStats(source).words;
}

const pad = (value: number) => String(value).padStart(2, "0");

/** 完整时间，如 2026-12-26 10:47。 */
export function formatSnapshotTime(savedAt: number): string {
  const date = new Date(savedAt);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** 相对时间：刚刚、N 分钟前、N 小时前，超过一天显示日期时间。 */
export function relativeSnapshotTime(savedAt: number, now = Date.now()): string {
  const diff = now - savedAt;
  if (diff < 60 * 1000) return "刚刚";
  if (diff < 60 * 60 * 1000) return `${Math.floor(diff / (60 * 1000))} 分钟前`;
  if (diff < 24 * 60 * 60 * 1000) return `${Math.floor(diff / (60 * 60 * 1000))} 小时前`;
  return formatSnapshotTime(savedAt);
}
