import MarkdownIt from "markdown-it";

const markdown = new MarkdownIt({ html: false, breaks: true });

export function renderArticle(source: string): string {
  return markdown.render(source);
}
