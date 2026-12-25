// 单条代码块行号：围栏信息串中带 line-numbers 等标记时，逐行加上行号。全部使用行内样式，便于复制到公众号。
const flags = new Set(["line-numbers", "linenumbers", "show-line-numbers", "showlinenumbers"]);

export const isLineNumberFlag = (token: string) => flags.has(token.toLowerCase());

// 高亮结果里可能有跨行的 <span>（多行注释、模板字符串）。在每行末尾关闭尚未结束的 span，并在下一行开头按原顺序重新打开。
export function splitHighlightedLines(html: string): string[] {
  const lines: string[] = [];
  const open: string[] = [];
  let line = "";
  for (const part of html.split(/(<\/?span[^>]*>|\n)/)) {
    if (part === "\n") {
      lines.push(line + "</span>".repeat(open.length));
      line = open.join("");
    } else if (part.startsWith("</span")) {
      open.pop();
      line += part;
    } else {
      if (part.startsWith("<span")) open.push(part);
      line += part;
    }
  }
  lines.push(line);
  return lines;
}

export function withLineNumbers(html: string, source: string): string {
  const lines = splitHighlightedLines(html);
  // 与普通代码块一致：末尾换行不额外产生一行。
  if (source.endsWith("\n")) lines.pop();
  if (lines.length === 0) return html;
  const digits = String(lines.length).length;
  const lineStyle = "display:block;padding-left:" + (digits + 2) + "ch;text-indent:-" + (digits + 2) + "ch";
  const numberStyle = "display:inline-block;min-width:" + digits
    + "ch;margin-right:2ch;text-align:right;color:#617069;font-variant-numeric:tabular-nums;user-select:none;-webkit-user-select:none";
  return lines.map((content, i) =>
    '<span style="' + lineStyle + '"><span data-line-number="" style="' + numberStyle + '">' + (i + 1) + "</span>"
    + content + (i < lines.length - 1 || source.endsWith("\n") ? "\n" : "") + "</span>"
  ).join("");
}
