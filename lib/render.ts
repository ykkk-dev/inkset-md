import MarkdownIt from "markdown-it";
import { highlightCode } from "./highlight";
import { isLineNumberFlag, withLineNumbers } from "./line-numbers";
import { articleStyles } from "./styles";
import { defaultTypography, type Typography } from "./typography";
import { numberHeadings } from "./heading-numbers";

const markdown = new MarkdownIt({ html: false, breaks: true });

markdown.renderer.rules.fence = (tokens, index) => {
  const token = tokens[index];
  // 信息串按空白拆分：line-numbers 等标记开启该代码块的行号，其余第一个词是语言。
  const info = token.info.trim().split(/\s+/).filter(Boolean);
  const numbered = info.some(isLineNumberFlag);
  const language = info.find(part => !isLineNumberFlag(part)) ?? "";
  let content = highlightCode(token.content, language) ?? markdown.utils.escapeHtml(token.content);
  if (numbered) content = withLineNumbers(content, token.content);
  return "<pre><samp>" + content + "</samp></pre>\n";
};

// 上标 ^x^ 与下标 ~x~（如 x^2^、H~2~O）：标记内不能有空白，~~ 仍是删除线。自写规则，不加依赖。
const unescapeMarks = (text: string) => text.replace(/\\([!-/:-@[-`{-~])/g, "$1");
const scripts = [["superscript", "^", /^\^((?:\\.|[^\s\\^])+)\^/, "sup"], ["subscript", "~", /^~((?:\\.|[^\s\\~])+)~(?!~)/, "sub"]] as const;
for (const [name, marker, pattern, tag] of scripts) {
  markdown.inline.ruler.after("emphasis", name, (state, silent) => {
    if (state.src[state.pos] !== marker || state.src[state.pos + 1] === marker) return false;
    const match = pattern.exec(state.src.slice(state.pos, state.posMax));
    if (!match) return false;
    if (!silent) {
      const open = state.push(tag + "_open", tag, 1);
      open.markup = marker;
      if (tag === "sup") open.attrSet("data-script", "");
      state.push("text", "", 0).content = unescapeMarks(match[1]);
      state.push(tag + "_close", tag, -1).markup = marker;
    }
    state.pos += match[0].length;
    return true;
  });
}

// 公众号正文不保留外部链接：外链改为「文字 + 上标序号」，并在文末列出参考链接。
const isExternal = (href: string) => /^(?:https?:)?\/\//i.test(href);
let footnotes: string[] = [];

markdown.core.ruler.push("external_footnotes", (state) => {
  footnotes = [];
  for (const block of state.tokens) {
    const children = block.children;
    if (!children) continue;
    for (let i = 0; i < children.length; i++) {
      const token = children[i];
      if (token.type !== "link_open") continue;
      const href = String(token.attrGet("href") ?? "");
      if (!isExternal(href)) continue;
      let number = footnotes.indexOf(href) + 1;
      if (number === 0) number = footnotes.push(href);
      token.meta = { footnote: number };
      let depth = 0;
      for (let j = i; j < children.length; j++) {
        if (children[j].type === "link_open") depth++;
        else if (children[j].type === "link_close" && --depth === 0) {
          const mark = new state.Token("html_inline", "", 0);
          mark.content = "<sup>[" + number + "]</sup>";
          children.splice(j + 1, 0, mark);
          break;
        }
      }
    }
  }
});

const renderLinkOpen = markdown.renderer.rules.link_open
  ?? ((tokens, index, options, _env, self) => self.renderToken(tokens, index, options));
markdown.renderer.rules.link_open = (tokens, index, options, env, self) =>
  tokens[index].meta?.footnote ? "" : renderLinkOpen(tokens, index, options, env, self);
const renderLinkClose = markdown.renderer.rules.link_close
  ?? ((tokens, index, options, _env, self) => self.renderToken(tokens, index, options));
markdown.renderer.rules.link_close = (tokens, index, options, env, self) => {
  for (let j = index - 1; j >= 0; j--) {
    if (tokens[j].type === "link_open") {
      return tokens[j].meta?.footnote ? "" : renderLinkClose(tokens, index, options, env, self);
    }
  }
  return renderLinkClose(tokens, index, options, env, self);
};

// Lists inside a list item sit tight against their parent instead of leaving a 1em gap.
markdown.core.ruler.push("mark_nested_lists", (state) => {
  let depth = 0;
  for (const token of state.tokens) {
    if (token.type === "list_item_open") depth++;
    else if (token.type === "list_item_close") depth--;
    else if (depth > 0 && (token.type === "bullet_list_open" || token.type === "ordered_list_open")) {
      token.attrSet("data-nested", "");
    }
  }
});

// 任务列表：列表项以 [ ] 或 [x] 开头时换成 ☐ / ☑ 字符（公众号不支持复选框），并隐藏该项的列表符号。
markdown.core.ruler.push("task_lists", (state) => {
  const tokens = state.tokens;
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i].type !== "list_item_open") continue;
    const inline = tokens[i + 1]?.type === "paragraph_open" ? tokens[i + 2] : undefined;
    const first = inline?.type === "inline" ? inline.children?.[0] : undefined;
    const match = first?.type === "text" ? /^\[([ xX])\][ \t]+(?=\S)/.exec(first.content) : null;
    if (!first || !match) continue;
    first.content = (match[1] === " " ? "☐ " : "☑ ") + first.content.slice(match[0].length);
    tokens[i].attrSet("data-task", "");
  }
});

// 单独成段且带 alt 的图片改为 figure，alt 作为图注显示在图片下方。
markdown.core.ruler.push("image_captions", (state) => {
  const tokens = state.tokens;
  for (let i = 1; i + 1 < tokens.length; i++) {
    const open = tokens[i - 1], children = tokens[i].children;
    if (open.type !== "paragraph_open" || open.hidden || children?.length !== 1) continue;
    const image = children[0];
    if (image.type !== "image" || !image.content.trim()) continue;
    open.tag = tokens[i + 1].tag = "figure";
    image.attrSet("data-figure", "");
  }
});

const renderImage = markdown.renderer.rules.image!;
markdown.renderer.rules.image = (tokens, index, options, env, self) => {
  const token = tokens[index];
  const html = renderImage(tokens, index, options, env, self);
  if (token.attrIndex("data-figure") < 0) return html;
  const caption = self.renderInlineAsText(token.children ?? [], options, env).trim();
  return html + "<figcaption>" + markdown.utils.escapeHtml(caption) + "</figcaption>";
};

// 表格：外层包一层可横向滚动的容器；正文偶数行加斑马纹；五列及以上的宽表按内容撑开，表头不换行。
const WIDE_TABLE_COLUMNS = 5;
markdown.core.ruler.push("table_layout", (state) => {
  const tokens = state.tokens;
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i].type !== "table_open") continue;
    let end = i, columns = 0, row = 0, inBody = false;
    for (; end < tokens.length && tokens[end].type !== "table_close"; end++) {
      const token = tokens[end];
      if (token.type === "th_open") columns++;
      else if (token.type === "tbody_open") inBody = true;
      else if (inBody && token.type === "tr_open" && ++row % 2 === 0) token.attrSet("data-stripe", "");
    }
    if (columns < WIDE_TABLE_COLUMNS) continue;
    tokens[i].attrSet("data-wide", "");
    for (let j = i; j < end; j++) if (tokens[j].type === "th_open") tokens[j].attrSet("data-wide", "");
  }
});

markdown.renderer.rules.table_open = (tokens, index, options, _env, self) =>
  '<section data-table-scroll="">' + self.renderToken(tokens, index, options);
markdown.renderer.rules.table_close = (tokens, index, options, _env, self) =>
  self.renderToken(tokens, index, options) + "</section>\n";

// 首行缩进只作用于正文段落：引用、列表内的段落，以及单独成段的图片（含带链接的图片）不缩进。
let indentParagraphs = false;
markdown.core.ruler.push("paragraph_indent", (state) => {
  if (!indentParagraphs) return;
  const tokens = state.tokens;
  let quote = 0, list = 0;
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (token.type === "blockquote_open") quote++;
    else if (token.type === "blockquote_close") quote--;
    else if (token.type === "bullet_list_open" || token.type === "ordered_list_open") list++;
    else if (token.type === "bullet_list_close" || token.type === "ordered_list_close") list--;
    else if (token.type === "paragraph_open" && token.tag === "p" && !token.hidden && quote === 0 && list === 0) {
      const children = tokens[i + 1]?.children ?? [];
      const content = children.filter(child => child.type !== "text" || child.content.trim() !== "");
      const images = content.filter(child => child.type === "image");
      const onlyLinks = content.every(child => child.type === "image" || child.type === "link_open" || child.type === "link_close");
      if (images.length === 1 && onlyLinks) continue;
      token.attrSet("data-indent", "");
    }
  }
});

markdown.core.ruler.push("heading_numbers", numberHeadings);

markdown.renderer.rules.code_block = (tokens, index) =>
  "<pre><samp>" + markdown.utils.escapeHtml(tokens[index].content) + "</samp></pre>\n";

export function renderArticle(source: string, accent?: string, typography: Typography = defaultTypography): string {
  indentParagraphs = typography.indent === true;
  const markup = markdown.render(source, { headingNumbers: typography.headingNumbers ?? "off" });
  if (!markup.trim()) return "";
  const styles = articleStyles(accent, typography);
  // Only opening tags produced by markdown-it enter this pass. Raw HTML is escaped.
  // markdown-it emits a style attribute for aligned table cells. Merge it with ours.
  const aligned = markup.replace(/<(td|th) style="text-align:(left|center|right)"/g,
    (_, name: string, align: string) => "<" + name + ' data-align="' + align + '"');
  const references = footnotes.length === 0 ? ""
    : (/<hr>\s*$/.test(aligned) ? "" : "<hr>") + "<p>参考链接</p>"
    + footnotes.map((href, i) => "<p>[" + (i + 1) + "] " + markdown.utils.escapeHtml(href) + "</p>").join("");
  const body = (aligned + references).replace(/<([a-z][a-z0-9]*)(?=[\s>])/g, (tag, name: string) =>
    styles[name] ? tag + ' style="' + styles[name] + '"' : tag
  ).replace(/(<(?:td|th) style="[^"]*)" data-align="(left|center|right)"/g, '$1;text-align:$2"')
    .replace(/(<(?:ul|ol) style="[^"]*)"([^>]*) data-nested=""/g, '$1;' + styles.nestedList + '"$2')
    .replace(/(<li style="[^"]*)" data-task=""/g, '$1;' + styles.taskItem + '"')
    .replace(/(<img style="[^"]*)"([^>]*) data-figure=""/g, '$1;' + styles.figureImage + '"$2')
    .replace(/<section style="[^"]*" data-table-scroll="">/g, '<section style="' + styles.tableScroll + '">')
    .replace(/(<(?:table|th) style="[^"]*)"([^>]*) data-wide=""/g, (_, open: string, rest: string) =>
      open + ";" + (open.startsWith("<table") ? styles.tableWide : styles.thWide) + '"' + rest)
    .replace(/<sup style="[^"]*" data-script="">/g, '<sup style="' + styles.scriptSup + '">')
    .replace(/(<p style="[^"]*)" data-indent=""/g, '$1;' + styles.paragraphIndent + '"')
    .replace(/<tr data-stripe="">/g, '<tr style="' + styles.trStripe + '">');
  return '<section style="' + styles.section + '">' + body + '</section>';
}
