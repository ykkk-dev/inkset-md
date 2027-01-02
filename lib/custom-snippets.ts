import type { Snippet } from "./snippets";

// 自定义常用片段：用户把常用的 Markdown 存起来，之后从「插入」菜单一键插入。只存在本机 localStorage。

export interface CustomSnippet {
  id: string;
  label: string;
  markdown: string;
}

export const customSnippetsKey = "md-wechat:custom-snippets:v1";
export const MAX_CUSTOM_SNIPPETS = 20;
export const MAX_LABEL_LENGTH = 20;
export const MAX_SNIPPET_LENGTH = 5000;

const chars = (text: string) => Array.from(text);

/** 名称去掉首尾空白、合并内部空白，并按码点截断到上限。 */
export function normalizeLabel(label: string): string {
  return chars(label.replace(/\s+/g, " ").trim()).slice(0, MAX_LABEL_LENGTH).join("");
}

/** 片段内容统一换行符并去掉首尾空行，插入时再按需补空行。 */
export function normalizeMarkdown(markdown: string): string {
  return markdown.replace(/\r\n?/g, "\n").replace(/^(?:[ \t]*\n)+/, "").replace(/\s+$/, "");
}

/** 取第一行非空文字（去掉标题、引用、列表等标记）作为默认名称。 */
export function defaultLabel(markdown: string): string {
  const line = normalizeMarkdown(markdown).split("\n").map(l => l.trim()).find(Boolean) ?? "";
  const text = line
    .replace(/^(?:>\s*)+/, "")
    .replace(/^#{1,6}\s+/, "")
    .replace(/^(?:[-*+]|\d+[.)])\s+/, "")
    .replace(/[*_`~]/g, "")
    .trim();
  const label = chars(text).slice(0, 12).join("");
  return label || "我的片段";
}

function isCustomSnippet(value: unknown): value is CustomSnippet {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  return typeof item.id === "string" && item.id.length > 0
    && typeof item.label === "string" && typeof item.markdown === "string";
}

/** 读取本地保存的片段，损坏、重复或空白的条目直接忽略。 */
export function decodeCustomSnippets(raw: string | null): CustomSnippet[] {
  if (!raw) return [];
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return [];
  }
  const list = (data as { version?: unknown; items?: unknown })?.version === 1 ? (data as { items?: unknown }).items : null;
  if (!Array.isArray(list)) return [];
  const seen = new Set<string>();
  const result: CustomSnippet[] = [];
  for (const item of list) {
    if (!isCustomSnippet(item) || seen.has(item.id)) continue;
    const markdown = normalizeMarkdown(item.markdown);
    if (!markdown.trim() || markdown.length > MAX_SNIPPET_LENGTH) continue;
    seen.add(item.id);
    result.push({ id: item.id, label: normalizeLabel(item.label) || defaultLabel(markdown), markdown });
    if (result.length >= MAX_CUSTOM_SNIPPETS) break;
  }
  return result;
}

export function encodeCustomSnippets(list: readonly CustomSnippet[]): string {
  return JSON.stringify({ version: 1, items: list.map(({ id, label, markdown }) => ({ id, label, markdown })) });
}

export type AddResult =
  | { ok: true; list: CustomSnippet[]; snippet: CustomSnippet; replaced: boolean }
  | { ok: false; error: string };

/**
 * 新增片段并放到最前面。内容与已有片段相同时只更新名称并移到最前，不重复保存。
 * 内容为空、过长或数量已满时返回错误提示。
 */
export function addCustomSnippet(list: readonly CustomSnippet[], label: string, markdown: string, id: string): AddResult {
  const body = normalizeMarkdown(markdown);
  if (!body.trim()) return { ok: false, error: "片段内容为空" };
  if (body.length > MAX_SNIPPET_LENGTH) return { ok: false, error: `片段太长，最多 ${MAX_SNIPPET_LENGTH} 个字符` };
  const name = normalizeLabel(label) || defaultLabel(body);
  const existing = list.find(item => item.markdown === body);
  if (existing) {
    const snippet = { ...existing, label: name };
    return { ok: true, list: [snippet, ...list.filter(item => item !== existing)], snippet, replaced: true };
  }
  if (list.length >= MAX_CUSTOM_SNIPPETS) return { ok: false, error: `最多保存 ${MAX_CUSTOM_SNIPPETS} 个片段，请先删除不用的` };
  const snippet = { id, label: name, markdown: body };
  return { ok: true, list: [snippet, ...list], snippet, replaced: false };
}

export function removeCustomSnippet(list: readonly CustomSnippet[], id: string): CustomSnippet[] {
  return list.filter(item => item.id !== id);
}

/** 转成插入用的片段：没有占位文字，插入后光标落在片段之后。 */
export function toSnippet(custom: CustomSnippet): Snippet {
  const preview = chars(custom.markdown.replace(/\s+/g, " ")).slice(0, 40).join("");
  return { id: `custom:${custom.id}`, label: custom.label, hint: preview, markdown: custom.markdown };
}
