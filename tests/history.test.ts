import { expect, test } from "bun:test";
import {
  AUTO_SNAPSHOT_INTERVAL, HISTORY_LIMIT, addSnapshot, autoSnapshotDue, autoSnapshotWait, captureSnapshot, clearHistory,
  decodeHistory, deleteSnapshot, encodeHistory, formatSnapshotTime, historyKey, readHistory, relativeSnapshotTime,
  removeSnapshot, snapshotTitle, snapshotWords, writeHistory, type HistoryStorage, type Snapshot,
} from "../lib/history";

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  const storage: HistoryStorage & { data: Map<string, string>; failWhen?: (value: string) => boolean } = {
    data,
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => {
      if (storage.failWhen?.(value)) throw new Error("QuotaExceededError");
      data.set(key, value);
    },
  };
  return storage;
}

const snap = (id: string, savedAt: number, source: string, reason: Snapshot["reason"] = "manual"): Snapshot =>
  ({ id, savedAt, source, reason });

test("addSnapshot puts newest first and records reason and time", () => {
  const first = addSnapshot([], "# 第一篇\n正文", "manual", 1000, "a");
  expect(first.added).toEqual(snap("a", 1000, "# 第一篇\n正文"));
  const second = addSnapshot(first.snapshots, "# 第二篇", "save", 2000, "b");
  expect(second.snapshots.map(item => item.id)).toEqual(["b", "a"]);
  expect(second.snapshots[0].reason).toBe("save");
});

test("addSnapshot skips blank content and consecutive duplicates", () => {
  expect(addSnapshot([], "", "manual").added).toBeNull();
  expect(addSnapshot([], "  \n\t ", "auto").added).toBeNull();
  const list = addSnapshot([], "同样的内容", "manual", 1, "a").snapshots;
  const dup = addSnapshot(list, "同样的内容", "save", 2, "b");
  expect(dup.added).toBeNull();
  expect(dup.snapshots).toHaveLength(1);
  // 非连续的相同内容可以再次记录
  const changed = addSnapshot(list, "改过的内容", "auto", 3, "c").snapshots;
  const again = addSnapshot(changed, "同样的内容", "manual", 4, "d");
  expect(again.added?.id).toBe("d");
  expect(again.snapshots.map(item => item.id)).toEqual(["d", "c", "a"]);
});

test("history keeps only the most recent N snapshots", () => {
  let list: Snapshot[] = [];
  for (let i = 0; i < HISTORY_LIMIT + 5; i++) list = addSnapshot(list, "版本 " + i, "auto", 1000 + i, "id" + i).snapshots;
  expect(list).toHaveLength(HISTORY_LIMIT);
  expect(list[0].source).toBe("版本 " + (HISTORY_LIMIT + 4));
  expect(list.at(-1)?.source).toBe("版本 5");
});

test("encode and decode round trip", () => {
  const list = [snap("b", 2000, "乙", "import"), snap("a", 1000, "甲", "restore")];
  expect(decodeHistory(encodeHistory(list))).toEqual(list);
  expect(JSON.parse(encodeHistory(list)).version).toBe(1);
});

test("decode ignores corrupted data and invalid entries", () => {
  expect(decodeHistory(null)).toEqual([]);
  expect(decodeHistory("")).toEqual([]);
  expect(decodeHistory("{not json")).toEqual([]);
  expect(decodeHistory(JSON.stringify({ version: 2, snapshots: [snap("a", 1, "x")] }))).toEqual([]);
  expect(decodeHistory(JSON.stringify({ version: 1, snapshots: "nope" }))).toEqual([]);
  const raw = JSON.stringify({
    version: 1,
    snapshots: [
      snap("ok", 3000, "有效"),
      null,
      "string",
      { id: "", savedAt: 1, source: "无 id" },
      { id: "t", savedAt: "1", source: "时间不是数字" },
      { id: "n", savedAt: Number.NaN, source: "NaN" },
      { id: "s", savedAt: 1, source: 42 },
      { id: "blank", savedAt: 1, source: "   " },
      { id: "r", savedAt: 2000, source: "未知来源", reason: "weird" },
      { id: "ok", savedAt: 1000, source: "重复 id" },
    ],
  });
  const list = decodeHistory(raw);
  expect(list.map(item => item.id)).toEqual(["ok", "r"]);
  expect(list[1].reason).toBe("manual");
});

test("decode sorts by time and trims to the limit", () => {
  const snapshots = Array.from({ length: HISTORY_LIMIT + 3 }, (_, i) => snap("id" + i, i, "内容" + i));
  const list = decodeHistory(JSON.stringify({ version: 1, snapshots }));
  expect(list).toHaveLength(HISTORY_LIMIT);
  expect(list[0].savedAt).toBe(HISTORY_LIMIT + 2);
});

test("captureSnapshot reads the latest stored list before writing", () => {
  const storage = memoryStorage();
  captureSnapshot(storage, "本页", "manual", 1000);
  // 另一个标签页写入了新版本
  storage.setItem(historyKey, encodeHistory([snap("other", 5000, "其他标签页"), ...readHistory(storage)]));
  const result = captureSnapshot(storage, "本页新内容", "save", 6000);
  expect(result.stored).toBe(true);
  expect(result.snapshots.map(item => item.source)).toEqual(["本页新内容", "其他标签页", "本页"]);
  expect(readHistory(storage)).toEqual(result.snapshots);
});

test("captureSnapshot reports duplicates without writing", () => {
  const storage = memoryStorage();
  captureSnapshot(storage, "内容", "manual", 1000);
  const before = storage.data.get(historyKey);
  const result = captureSnapshot(storage, "内容", "save", 2000);
  expect(result.added).toBeNull();
  expect(storage.data.get(historyKey)).toBe(before);
});

test("writeHistory drops oldest snapshots when storage quota is exceeded", () => {
  const storage = memoryStorage();
  const list = [snap("c", 3, "丙丙丙"), snap("b", 2, "乙乙乙"), snap("a", 1, "甲甲甲")];
  storage.failWhen = value => decodeHistory(value).length > 2;
  expect(writeHistory(storage, list)).toBe(true);
  expect(readHistory(storage).map(item => item.id)).toEqual(["c", "b"]);
});

test("writeHistory fails safely without erasing existing history", () => {
  const storage = memoryStorage();
  writeHistory(storage, [snap("a", 1, "原有")]);
  storage.failWhen = value => decodeHistory(value).length > 0;
  expect(writeHistory(storage, [snap("b", 2, "新的"), snap("a", 1, "原有")])).toBe(false);
  expect(readHistory(storage).map(item => item.id)).toEqual(["a"]);
  const throwing: HistoryStorage = { getItem: () => { throw new Error("denied"); }, setItem: () => { throw new Error("denied"); } };
  expect(readHistory(throwing)).toEqual([]);
  expect(writeHistory(throwing, [])).toBe(false);
});

test("delete and clear snapshots", () => {
  const storage = memoryStorage();
  writeHistory(storage, [snap("c", 3, "丙"), snap("b", 2, "乙"), snap("a", 1, "甲")]);
  expect(removeSnapshot(readHistory(storage), "b").map(item => item.id)).toEqual(["c", "a"]);
  const deleted = deleteSnapshot(storage, "b");
  expect(deleted.stored).toBe(true);
  expect(readHistory(storage).map(item => item.id)).toEqual(["c", "a"]);
  expect(clearHistory(storage)).toBe(true);
  expect(readHistory(storage)).toEqual([]);
});

test("auto snapshot waits for the minimum interval", () => {
  expect(AUTO_SNAPSHOT_INTERVAL).toBe(5 * 60 * 1000);
  expect(autoSnapshotDue([], 0)).toBe(true);
  const list = [snap("a", 10_000, "内容")];
  expect(autoSnapshotDue(list, 10_000 + AUTO_SNAPSHOT_INTERVAL - 1)).toBe(false);
  expect(autoSnapshotDue(list, 10_000 + AUTO_SNAPSHOT_INTERVAL)).toBe(true);
  expect(autoSnapshotWait(list, 10_000 + 60_000)).toBe(AUTO_SNAPSHOT_INTERVAL - 60_000);
  expect(autoSnapshotWait(list, 10_000 + AUTO_SNAPSHOT_INTERVAL + 5)).toBe(0);
  expect(autoSnapshotWait([], 0)).toBe(0);
});

test("snapshot title prefers the first heading, then the first non-empty line", () => {
  expect(snapshotTitle("开头一段\n\n## 真正的标题 ##\n正文")).toBe("真正的标题");
  expect(snapshotTitle("\n\n> 引用的第一句\n其他")).toBe("引用的第一句");
  expect(snapshotTitle("- **列表**项 [链接](https://example.com)")).toBe("列表项 链接");
  expect(snapshotTitle("#\n## \n只有正文")).toBe("只有正文");
  expect(snapshotTitle("![图](a.png)\n")).toBe("图");
  expect(snapshotTitle("***")).toBe("未命名草稿");
  const long = "# " + "长".repeat(60);
  expect(snapshotTitle(long)).toBe("长".repeat(40) + "…");
});

test("snapshot word count ignores Markdown markup", () => {
  expect(snapshotWords("# 标题\n\n你好 world")).toBe(snapshotWords("标题\n\n你好 world"));
  expect(snapshotWords("你好世界")).toBe(4);
});

test("time formatting", () => {
  const at = new Date(2026, 11, 26, 9, 5).getTime();
  expect(formatSnapshotTime(at)).toBe("2026-12-26 09:05");
  expect(relativeSnapshotTime(at, at + 20_000)).toBe("刚刚");
  expect(relativeSnapshotTime(at, at + 3 * 60_000)).toBe("3 分钟前");
  expect(relativeSnapshotTime(at, at + 2 * 3600_000)).toBe("2 小时前");
  expect(relativeSnapshotTime(at, at + 26 * 3600_000)).toBe("2026-12-26 09:05");
});
