export const ink = "#205c39";

export function articleStyles(accent = ink): Record<string, string> {
  return {
    section: "color:#29312c;font-family:Georgia,'Songti SC','STSong','Noto Serif CJK SC',serif;font-size:16px;line-height:1.9;letter-spacing:.035em;overflow-wrap:anywhere",
    h1: "font-size:2em;line-height:1.35;color:#19251e;margin:0 0 .62em;padding:0 0 .42em;border-bottom:2px solid " + accent,
    h2: "font-size:1.45em;line-height:1.5;color:" + accent + ";margin:1.3em 0 .65em;padding:0 0 .16em;border-bottom:1px solid " + accent,
    p: "margin:0 0 1em",
  };
}
