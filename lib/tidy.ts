// 一键整理 Markdown 原文：合并多余空行、在中文与英文/数字之间补空格（盘古之白）。
// 围栏代码块原样保留；行内代码、链接地址、自动链接与 HTML 标签内部不补空格。

export interface TidyResult {
  text: string;
  /** 删除的多余空行数（含文首空行） */
  blankLines: number;
  /** 补上的空格数 */
  spaces: number;
}

const CJK = "\u2e80-\u2eff\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff";
const CJK_THEN_LATIN = new RegExp(`([${CJK}])([A-Za-z0-9])`, "g");
const LATIN_THEN_CJK = new RegExp(`([A-Za-z0-9])([${CJK}])`, "g");
// 需要原样保留的行内片段：行内代码、链接/图片地址、<自动链接或 HTML 标签>
const PROTECTED = /(`+)[\s\S]*?\1|\]\([^)]*\)|<[^<>\n]+>/g;
const FENCE = /^ {0,3}(`{3,}|~{3,})/;

/** 在一行普通文本中补空格，返回新文本与补上的数量。 */
export function spaceLine(line: string): { text: string; spaces: number } {
  let spaces = 0;
  const fix = (part: string) => part
    .replace(CJK_THEN_LATIN, (_, a, b) => { spaces++; return a + " " + b; })
    .replace(LATIN_THEN_CJK, (_, a, b) => { spaces++; return a + " " + b; });
  let out = "";
  let last = 0;
  for (const match of line.matchAll(PROTECTED)) {
    const at = match.index ?? 0;
    out += fix(line.slice(last, at)) + match[0];
    last = at + match[0].length;
  }
  out += fix(line.slice(last));
  return { text: out, spaces };
}

export function tidyMarkdown(source: string): TidyResult {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const out: string[] = [];
  let fence: string | null = null;
  let blankLines = 0;
  let spaces = 0;

  for (const line of lines) {
    if (fence) {
      out.push(line);
      const close = line.match(FENCE);
      if (close && close[1][0] === fence[0] && close[1].length >= fence.length && !line.slice(close[0].length).trim()) fence = null;
      continue;
    }
    const open = line.match(FENCE);
    if (open) {
      fence = open[1];
      out.push(line);
      continue;
    }
    if (!line.trim()) {
      // 文首空行与连续空行只保留一个（文首不保留）
      if (out.length === 0 || out[out.length - 1] === "") blankLines++;
      else out.push("");
      continue;
    }
    const fixed = spaceLine(line);
    spaces += fixed.spaces;
    out.push(fixed.text);
  }

  // 文末空行统一为一个换行结尾；未闭合的代码块保持原样
  if (!fence) while (out.length && out[out.length - 1] === "") { out.pop(); blankLines++; }
  let text = out.join("\n");
  if (text && !fence) {
    text += "\n";
    blankLines = Math.max(0, blankLines - 1);
  }
  return { text, blankLines, spaces };
}
