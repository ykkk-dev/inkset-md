export const MAX_IMPORT_BYTES = 2 * 1024 * 1024;
export const ACCEPT_EXTENSIONS = ".md,.markdown,.mdown,.mkd,.txt,text/markdown,text/plain";

const SUPPORTED_NAME = /\.(?:md|markdown|mdown|mkd|txt)$/i;
const FALLBACK_BASENAME = "墨排文稿";
const MAX_BASENAME_CHARS = 60;

export type ImportResult =
  | { ok: true; content: string; name: string }
  | { ok: false; error: string };

export function isSupportedMarkdownFile(name: string): boolean {
  return SUPPORTED_NAME.test(name.trim());
}

export function normalizeImportedMarkdown(text: string): string {
  const withoutBom = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  return withoutBom.replace(/\r\n?/g, "\n");
}

function stripInlineSyntax(line: string): string {
  return line
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/(\*\*|__|~~|\^|~|\*|_)/g, "");
}

function sanitizeBasename(raw: string): string {
  const cleaned = stripInlineSyntax(raw)
    .replace(/[<>:"/\\|?*\x00-\x1f]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^\.+|\.+$/g, "")
    .trim();
  const capped = Array.from(cleaned).slice(0, MAX_BASENAME_CHARS).join("").trim();
  return capped || FALLBACK_BASENAME;
}

/**
 * 从 Markdown 内容推断导出文件名：优先取第一个标题，否则取首个非空正文行，
 * 过滤非法文件名字符后补上 .md 后缀。
 */
export function suggestExportFilename(markdown: string): string {
  const lines = normalizeImportedMarkdown(markdown).split("\n");
  let fence: string | null = null;
  let firstText = "";

  for (const line of lines) {
    const trimmed = line.trim();
    const fenceMatch = trimmed.match(/^(`{3,}|~{3,})/);
    if (fenceMatch) {
      if (!fence) fence = fenceMatch[1][0];
      else if (trimmed[0] === fence) fence = null;
      continue;
    }
    if (fence || !trimmed) continue;

    const heading = trimmed.match(/^#{1,6}[ \t]+(.+?)[ \t]*#*[ \t]*$/);
    if (heading) return `${sanitizeBasename(heading[1])}.md`;

    if (!firstText && !/^([-*_]\s*){3,}$/.test(trimmed)) {
      const plain = trimmed.replace(/^>+\s*/, "").replace(/^[-*+]\s+(?:\[[ xX]\]\s+)?/, "");
      const candidate = sanitizeBasename(plain);
      if (candidate !== FALLBACK_BASENAME || plain.trim() === FALLBACK_BASENAME) {
        firstText = candidate;
      }
    }
  }

  return `${firstText || FALLBACK_BASENAME}.md`;
}

export async function readMarkdownFile(
  file: Pick<File, "name" | "size" | "text">,
): Promise<ImportResult> {
  if (!isSupportedMarkdownFile(file.name)) {
    return { ok: false, error: "仅支持导入 .md、.markdown 或 .txt 文件" };
  }
  if (file.size > MAX_IMPORT_BYTES) {
    return { ok: false, error: "文件超过 2 MB，请拆分后再导入" };
  }
  let raw: string;
  try {
    raw = await file.text();
  } catch {
    return { ok: false, error: "读取文件失败，请重试" };
  }
  if (raw.includes("\0")) {
    return { ok: false, error: "文件不是纯文本，无法导入" };
  }
  return { ok: true, content: normalizeImportedMarkdown(raw), name: file.name };
}

export function downloadMarkdown(markdown: string, filename = suggestExportFilename(markdown)): string {
  const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}
