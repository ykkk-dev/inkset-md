import { useMemo, useRef, useState, type CSSProperties } from "react";
import { articleStats } from "../lib/stats";
import { gutterWidth, lineAtOffset } from "../lib/gutter";
import { scrollRatio } from "../lib/scroll";

type Props = { value: string; onChange: (value: string) => void; onScrollRatio?: (ratio: number) => void };

export function Editor({ value, onChange, onScrollRatio }: Props) {
  const stats = useMemo(() => articleStats(value), [value]);
  const ruler = useRef<HTMLDivElement>(null);
  const [activeLine, setActiveLine] = useState(1);
  const rows = useMemo(() => value.split("\n"), [value]);
  const lines = useMemo(() => rows.map((line, i) =>
    <div data-line={i + 1} data-active={i + 1 === activeLine || undefined} key={i}>{line + "\u200b"}</div>
  ), [rows, activeLine]);
  const track = (area: HTMLTextAreaElement) => setActiveLine(lineAtOffset(area.value, area.selectionStart));
  return <section className="pane editor-pane" aria-label="Markdown 编辑器">
    <div className="pane-head"><strong><span className="md-mark" aria-hidden="true">M↓</span>Markdown</strong><small title="汉字按字、英文按词统计，不含 Markdown 标记">字数：{stats.words}{stats.minutes ? ` · 约 ${stats.minutes} 分钟读完` : ""}</small></div>
    <div className="writing-area" style={{ "--gutter": `${gutterWidth(rows.length)}px` } as CSSProperties}>
      <div ref={ruler} className="line-ruler" aria-hidden="true">
        {lines}
      </div>
      <textarea onScroll={event => {
        const area = event.currentTarget;
        if (ruler.current) ruler.current.scrollTop = area.scrollTop;
        onScrollRatio?.(scrollRatio(area.scrollTop, area.scrollHeight, area.clientHeight));
      }} aria-label="Markdown 原文" spellCheck={false} value={value}
      onSelect={event => track(event.currentTarget)}
      onChange={event => { onChange(event.target.value); track(event.target); }} placeholder="从一个标题开始……" />
    </div>
  </section>;
}
