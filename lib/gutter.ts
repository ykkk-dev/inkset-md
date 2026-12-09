/** 光标偏移量所在的行号（从 1 开始）。 */
export function lineAtOffset(text: string, offset: number) {
  let line = 1;
  const end = Math.max(0, Math.min(offset, text.length));
  for (let i = 0; i < end; i++) if (text.charCodeAt(i) === 10) line++;
  return line;
}

/** 行号栏宽度（px）：至少按两位数留宽，行数变多时随位数加宽。 */
export function gutterWidth(lineCount: number) {
  const digits = Math.max(2, String(Math.max(1, lineCount)).length);
  return 20 + digits * 8;
}
