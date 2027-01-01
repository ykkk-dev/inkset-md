import type { StateCore, Token } from "markdown-it";

// 标题自动编号：只在渲染时添加，不修改原文。
export type HeadingNumbering = "off" | "chinese" | "numeric";
const manualNumber = /^(?:[一二三四五六七八九十百千万零〇两]+[、．.]|\d+[、．)）]|\d+\.(?!\d)|\d+(?:\.\d+)+(?:\s|、|$)|[（(](?:\d+|[一二三四五六七八九十百千万零〇两]+)[）)]|第(?:\d+|[一二三四五六七八九十百千万零〇两]+)(?:章|节|篇|部分|讲))/;

export function toChineseNumber(n: number): string {
  const digits = ["零", "一", "二", "三", "四", "五", "六", "七", "八", "九"];
  if (!Number.isInteger(n) || n < 0 || n > 9999) return String(n);
  if (n < 10) return digits[n];
  const units = ["", "十", "百", "千"];
  const text = String(n);
  let result = "";
  let pendingZero = false;
  for (let i = 0; i < text.length; i++) {
    const digit = Number(text[i]);
    const unit = text.length - i - 1;
    if (digit === 0) {
      pendingZero = true;
      continue;
    }
    if (pendingZero) result += "零";
    pendingZero = false;
    if (!(digit === 1 && unit === 1 && i === 0)) result += digits[digit];
    result += units[unit];
  }
  return result;
}

function headingPrefix(path: number[], mode: HeadingNumbering): string {
  if (mode === "numeric") return path.join(".") + " ";
  const n = path[path.length - 1];
  switch (path.length) {
    case 1: return toChineseNumber(n) + "、";
    case 2: return "（" + toChineseNumber(n) + "）";
    case 3: return n + ". ";
    case 4: return "（" + n + "）";
    default: return path.join(".") + " ";
  }
}

function inlineText(children: Token[]): string {
  return children.map(child => {
    if (child.type === "text" || child.type === "text_special" || child.type === "code_inline") return child.content;
    if (child.type === "softbreak" || child.type === "hardbreak") return " ";
    return "";
  }).join("").trim();
}

type Heading = { level: number; inline: Token; text: string };

export function numberHeadings(state: StateCore): void {
  const mode: unknown = state.env?.headingNumbers;
  if (mode !== "chinese" && mode !== "numeric") return;

  const headings: Heading[] = [];
  const tokens = state.tokens;
  for (let i = 0; i < tokens.length; i++) {
    const open = tokens[i], inline = tokens[i + 1];
    // 引用和列表中的标题、空标题不参与编号。
    if (open.type !== "heading_open" || open.level !== 0 || inline?.type !== "inline") continue;
    const children = inline.children ?? [];
    const text = inlineText(children);
    if (!text && !children.some(child => child.type === "image")) continue;
    headings.push({ level: Number(open.tag.slice(1)), inline, text });
  }

  // 文章开头的唯一一级标题视为文章总标题，后续章节从二级及以下开始编号。
  if (headings.length > 1 && headings[0].level === 1
    && headings.filter(heading => heading.level === 1).length === 1) {
    headings.shift();
  }
  if (headings.length === 0) return;

  const base = Math.min(...headings.map(heading => heading.level));
  const counters = [0, 0, 0, 0, 0, 0];
  for (const heading of headings) {
    const depth = heading.level - base;
    // 跳级时（如二级标题下直接写四级标题）补出缺少的上级编号。
    for (let d = 0; d < depth; d++) if (counters[d] === 0) counters[d] = 1;
    counters[depth]++;
    for (let d = depth + 1; d < counters.length; d++) counters[d] = 0;
    // 用户已经手写编号的标题保留原样，但仍计入章节顺序。
    if (manualNumber.test(heading.text)) continue;
    const prefix = new state.Token("text", "", 0);
    prefix.content = headingPrefix(counters.slice(0, depth + 1), mode);
    heading.inline.children?.unshift(prefix);
  }
}
