import { articleStats } from "./stats";

export type CursorState = {
  line: number;
  column: number;
  selectedWords: number;
  selectedChars: number;
};

export type SelectionDirection = "forward" | "backward" | "none" | null | undefined;

function codePointCount(text: string): number {
  let count = 0;
  for (const _ of text) count++;
  return count;
}

/** 计算当前光标所在行、列（均从 1 开始）及选区字数/字符数。 */
export function cursorState(
  text: string,
  selectionStart: number,
  selectionEnd: number = selectionStart,
  direction?: SelectionDirection,
): CursorState {
  const clamp = (n: number) => Math.max(0, Math.min(Number.isFinite(n) ? Math.trunc(n) : 0, text.length));
  const rawStart = clamp(selectionStart);
  const rawEnd = clamp(selectionEnd);
  const start = Math.min(rawStart, rawEnd);
  const end = Math.max(rawStart, rawEnd);
  const caret = direction === "backward" ? start : end;

  let line = 1;
  let lineStart = 0;
  for (let i = 0; i < caret; i++) {
    if (text.charCodeAt(i) === 10) {
      line++;
      lineStart = i + 1;
    }
  }

  let linePrefix = text.slice(lineStart, caret);
  if (linePrefix.endsWith("\r")) linePrefix = linePrefix.slice(0, -1);
  const column = codePointCount(linePrefix) + 1;

  if (end <= start) {
    return { line, column, selectedWords: 0, selectedChars: 0 };
  }

  const selected = text.slice(start, end);
  const selectedChars = codePointCount(selected.replace(/\r\n/g, "\n"));
  const selectedWords = articleStats(selected).words;
  return { line, column, selectedWords, selectedChars };
}
