import { presets, themeTint, validAccent } from "./themes";
import { defaultTypography, normalizeTypography, type Typography } from "./typography";

export function articleStyles(accent: string = presets[0].accent, typography: Typography = defaultTypography): Record<string, string> {
  if (!validAccent(accent)) accent = presets[0].accent;
  const { fontSize, lineHeight } = normalizeTypography(typography);
  return {
    section: "color:#29312c;font-family:Georgia,'Songti SC','STSong','Noto Serif CJK SC',serif;font-size:" + fontSize + "px;line-height:" + lineHeight + ";letter-spacing:.035em;overflow-wrap:anywhere",
    h1: "font-size:2.15em;line-height:1.35;color:#19251e;margin:0 0 .62em;padding:0 0 .42em;border-bottom:2px solid " + accent,
    h2: "font-size:1.45em;line-height:1.5;color:" + accent + ";margin:1.3em 0 .65em;padding:0 0 .16em;border-bottom:1px solid " + accent,
    h3: "font-size:1.18em;line-height:1.5;margin:1.1em 0 .5em;color:" + accent,
    h4: "font-size:1.05em;margin:1em 0 .5em",
    h5: "font-size:1em;margin:1em 0 .5em",
    h6: "font-size:.95em;margin:1em 0 .5em",
    blockquote: "margin:1.2em 0;padding:.7em 1em .01em;background:" + themeTint(accent) + ";color:" + accent + ";border-left:3px solid " + accent + ";font-style:italic",
    ul: "margin:0 0 1em;padding-left:1.7em;list-style-type:disc",
    ol: "margin:0 0 1em;padding-left:1.7em;list-style-type:decimal",
    li: "margin:.18em 0",
    nestedList: "margin:.18em 0 0",
    taskItem: "list-style-type:none;margin-left:-1.2em",
    a: "color:" + accent + ";text-decoration:underline;overflow-wrap:anywhere",
    strong: "font-weight:700",
    em: "font-style:italic",
    s: "text-decoration:line-through",
    hr: "border:0;border-top:1px solid #d6dfd8;margin:1.6em 0",
    pre: "margin:1.2em 0;padding:14px 17px;background:#f4f5f2;color:#293a30;border:1px solid #dce2da;border-radius:5px;white-space:pre-wrap;overflow-wrap:anywhere;tab-size:2;line-height:1.6",
    samp: "font-family:Menlo,Consolas,monospace;font-size:.86em",
    code: "font-family:Menlo,Consolas,monospace;font-size:.9em;background:#eef2ee;padding:.12em .3em;border-radius:3px",
    img: "display:block;max-width:100%;height:auto;margin:1em auto",
    figure: "margin:1em 0 1.2em;text-align:center",
    figureImage: "margin:0 auto .5em",
    figcaption: "font-size:.82em;line-height:1.6;color:#616c65;letter-spacing:.02em;text-align:center",
    tableScroll: "margin:1.2em 0;overflow-x:auto;-webkit-overflow-scrolling:touch",
    table: "border-collapse:collapse;width:100%;table-layout:fixed;margin:0;font-size:.92em",
    tableWide: "table-layout:auto;width:auto;min-width:100%",
    trStripe: "background:#f7f9f6",
    th: "border:1px solid #d5ddd5;padding:.5em .65em;background:" + themeTint(accent) + ";font-weight:700",
    thWide: "white-space:nowrap",
    td: "border:1px solid #d5ddd5;padding:.5em .65em;vertical-align:top;overflow-wrap:anywhere",
    sup: "font-size:.72em;line-height:0;color:" + accent,
    scriptSup: "font-size:.75em;line-height:0;vertical-align:super",
    sub: "font-size:.75em;line-height:0;vertical-align:sub",
    p: "margin:0 0 1em",
    paragraphIndent: "text-indent:2em",
  };
}
