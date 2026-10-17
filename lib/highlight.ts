import hljs from "highlight.js/lib/core";
import javascript from "highlight.js/lib/languages/javascript";
import typescript from "highlight.js/lib/languages/typescript";
import json from "highlight.js/lib/languages/json";

hljs.registerLanguage("javascript", javascript);
hljs.registerLanguage("typescript", typescript);
hljs.registerLanguage("json", json);

const tokenColors: Record<string, string> = {
  keyword: "#804783", literal: "#80541b", number: "#80541b",
  string: "#236642", attr: "#315c86", title: "#315c86",
  comment: "#617069", built_in: "#754923", variable: "#674c73",
};

export function highlightCode(code: string, language: string): string | undefined {
  if (!language || !hljs.getLanguage(language)) return undefined;
  const highlighted = hljs.highlight(code, { language, ignoreIllegals: true }).value;
  return highlighted.replace(/<span class="hljs-([\w-]+)[^"]*">/g, (_, kind: string) =>
    tokenColors[kind] ? '<span style="color:' + tokenColors[kind] + '">' : "<span>"
  );
}
