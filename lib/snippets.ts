// 一键插入的常用块：纯 Markdown 片段，插入后在墨排的公众号排版中直接呈现。

export type SnippetId = "divider" | "quote-card" | "follow-guide";

export interface Snippet {
  /** 内置块用固定 id，自定义片段以 custom: 开头 */
  id: SnippetId | `custom:${string}`;
  label: string;
  hint: string;
  markdown: string;
  /** 相对片段开头的占位文字范围，插入后自动选中，方便直接改写 */
  select?: readonly [number, number];
}

const QUOTE_CARD = "> **引用标题**\n>\n> 在这里写下想强调的一句话或一段摘录。";
const QUOTE_PLACEHOLDER = "在这里写下想强调的一句话或一段摘录。";

export const snippets: readonly Snippet[] = [
  { id: "divider", label: "分割线", hint: "在段落之间插入一条分隔线", markdown: "---" },
  {
    id: "quote-card",
    label: "引用卡片",
    hint: "插入带主题底色的引用块",
    markdown: QUOTE_CARD,
    select: [QUOTE_CARD.indexOf(QUOTE_PLACEHOLDER), QUOTE_CARD.indexOf(QUOTE_PLACEHOLDER) + QUOTE_PLACEHOLDER.length],
  },
  {
    id: "follow-guide",
    label: "文末关注引导",
    hint: "在文末插入感谢阅读与关注提示",
    markdown: "> **感谢阅读**\n>\n> 如果这篇文章对你有帮助，欢迎**点赞、在看、转发**，也欢迎关注我们，不错过下一篇更新。",
  },
];

export interface InsertResult {
  text: string;
  selectionStart: number;
  selectionEnd: number;
}

const clamp = (value: number, max: number) =>
  Number.isFinite(value) ? Math.max(0, Math.min(max, Math.trunc(value))) : max;

// 片段前后需要补的换行数，使它与相邻内容之间隔一个空行，块级语法才能正确解析。
function breaksBefore(before: string): number {
  if (!before.trim()) return 0;
  if (/\n[ \t]*\n$/.test(before)) return 0;
  return before.endsWith("\n") ? 1 : 2;
}

function breaksAfter(after: string): number {
  if (!after.trim()) return 1;
  if (/^\n[ \t]*\n/.test(after)) return 0;
  return after.startsWith("\n") ? 1 : 2;
}

/**
 * 在选区 [start, end) 处插入片段（有选区时替换选中内容），按需补足空行。
 * 返回新文本与插入后的选区：片段带占位文字时选中占位文字，否则光标落在片段之后的下一行。
 * 选区越界时会被收拢到文本范围内，start > end 时自动交换。
 */
export function insertSnippet(text: string, start: number, end: number, snippet: Snippet): InsertResult {
  // 只有空白的文档视为空文档，片段从首行开始
  if (!text.trim()) {
    text = "";
    start = end = 0;
  }
  let from = clamp(start, text.length);
  let to = clamp(end, text.length);
  if (from > to) [from, to] = [to, from];

  const before = text.slice(0, from);
  const after = text.slice(to);
  // 文档开头只剩空白时一并去掉，片段从首行开始
  const prefix = before.trim() ? before : "";
  const lead = "\n".repeat(breaksBefore(before));
  const tail = "\n".repeat(breaksAfter(after));
  const body = snippet.markdown;

  const bodyStart = prefix.length + lead.length;
  const next = prefix + lead + body + tail + after;
  let selectionStart: number;
  let selectionEnd: number;
  if (snippet.select) {
    selectionStart = bodyStart + snippet.select[0];
    selectionEnd = bodyStart + snippet.select[1];
  } else {
    // 光标移到片段之后的下一行，继续输入不会破坏片段本身（如 ---）
    const rest = next.slice(bodyStart + body.length);
    selectionStart = selectionEnd = bodyStart + body.length + (rest.startsWith("\n") ? 1 : 0);
  }
  return { text: next, selectionStart, selectionEnd };
}
