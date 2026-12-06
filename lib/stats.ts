export type ArticleStats = { words: number; minutes: number };

const CJK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/gu;
const LATIN_WORD = /[\p{L}\p{N}]+(?:['’.-][\p{L}\p{N}]+)*/gu;
// 中文约 400 字/分钟，英文约 200 词/分钟
const CJK_PER_MINUTE = 400;
const WORDS_PER_MINUTE = 200;

function stripMarkdown(source: string): string {
  return source
    .replace(/^\s*(```|~~~).*$/gm, "")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/^\s*(?:#{1,6}|>+|[-*+]|\d+[.)])\s+/gm, "")
    .replace(/^\s*\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)*\|?\s*$/gm, "")
    .replace(/[*_~`|#>]/g, " ");
}

/** 统计正文字数：汉字/假名/谚文按字计，拉丁文字与数字按词计，忽略 Markdown 标记和链接地址。 */
export function articleStats(source: string): ArticleStats {
  const text = stripMarkdown(source);
  const cjk = text.match(CJK)?.length ?? 0;
  const latin = text.replace(CJK, " ").match(LATIN_WORD)?.length ?? 0;
  const words = cjk + latin;
  const minutes = words ? Math.max(1, Math.ceil(cjk / CJK_PER_MINUTE + latin / WORDS_PER_MINUTE)) : 0;
  return { words, minutes };
}
