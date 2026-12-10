import hljs from "highlight.js/lib/core";
import javascript from "highlight.js/lib/languages/javascript";
import typescript from "highlight.js/lib/languages/typescript";
import bash from "highlight.js/lib/languages/bash";
import css from "highlight.js/lib/languages/css";
import xml from "highlight.js/lib/languages/xml";
import json from "highlight.js/lib/languages/json";
import python from "highlight.js/lib/languages/python";
import go from "highlight.js/lib/languages/go";
import java from "highlight.js/lib/languages/java";
import sql from "highlight.js/lib/languages/sql";
import yaml from "highlight.js/lib/languages/yaml";
import markdownLang from "highlight.js/lib/languages/markdown";

hljs.registerLanguage("javascript", javascript);
hljs.registerLanguage("typescript", typescript);
hljs.registerLanguage("json", json);
hljs.registerLanguage("bash", bash);
hljs.registerLanguage("css", css);
hljs.registerLanguage("xml", xml);
hljs.registerLanguage("python", python);
hljs.registerLanguage("go", go);
hljs.registerLanguage("java", java);
hljs.registerLanguage("sql", sql);
hljs.registerLanguage("yaml", yaml);
hljs.registerLanguage("markdown", markdownLang);

const tokenColors: Record<string, string> = {
  keyword: "#804783", literal: "#80541b", number: "#80541b",
  string: "#236642", attr: "#315c86", title: "#315c86",
  comment: "#617069", built_in: "#754923", variable: "#674c73",
  type: "#754923", meta: "#617069", section: "#315c86", bullet: "#80541b",
};

export function highlightCode(code: string, language: string): string | undefined {
  if (!language || !hljs.getLanguage(language)) return undefined;
  const highlighted = hljs.highlight(code, { language, ignoreIllegals: true }).value;
  return highlighted.replace(/<span class="hljs-([\w-]+)[^"]*">/g, (_, kind: string) =>
    tokenColors[kind] ? '<span style="color:' + tokenColors[kind] + '">' : "<span>"
  );
}
