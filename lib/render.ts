import MarkdownIt from "markdown-it";
import { articleStyles } from "./styles";

const markdown = new MarkdownIt({ html: false, breaks: true });

export function renderArticle(source: string, accent?: string): string {
  const markup = markdown.render(source);
  if (!markup.trim()) return "";
  const styles = articleStyles(accent);
  // Only opening tags produced by markdown-it enter this pass. Raw HTML is escaped.
  const body = markup.replace(/<([a-z][a-z0-9]*)(?=[\s>])/g, (tag, name: string) =>
    styles[name] ? tag + ' style="' + styles[name] + '"' : tag
  );
  return '<section style="' + styles.section + '">' + body + '</section>';
}
