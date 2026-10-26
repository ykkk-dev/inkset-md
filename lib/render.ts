import MarkdownIt from "markdown-it";
import { highlightCode } from "./highlight";
import { articleStyles } from "./styles";

const markdown = new MarkdownIt({ html: false, breaks: true });

markdown.renderer.rules.fence = (tokens, index) => {
  const token = tokens[index];
  const language = token.info.trim().split(/\s+/, 1)[0];
  const content = highlightCode(token.content, language) ?? markdown.utils.escapeHtml(token.content);
  return "<pre><samp>" + content + "</samp></pre>\n";
};

markdown.renderer.rules.code_block = (tokens, index) =>
  "<pre><samp>" + markdown.utils.escapeHtml(tokens[index].content) + "</samp></pre>\n";

export function renderArticle(source: string, accent?: string): string {
  const markup = markdown.render(source);
  if (!markup.trim()) return "";
  const styles = articleStyles(accent);
  // Only opening tags produced by markdown-it enter this pass. Raw HTML is escaped.
  // markdown-it emits a style attribute for aligned table cells. Merge it with ours.
  const aligned = markup.replace(/<(td|th) style="text-align:(left|center|right)">/g,
    (_, name: string, align: string) => "<" + name + ' data-align="' + align + '">');
  const body = aligned.replace(/<([a-z][a-z0-9]*)(?=[\s>])/g, (tag, name: string) =>
    styles[name] ? tag + ' style="' + styles[name] + '"' : tag
  ).replace(/(<(?:td|th) style="[^"]*)" data-align="(left|center|right)"/g, '$1;text-align:$2"');
  return '<section style="' + styles.section + '">' + body + '</section>';
}
