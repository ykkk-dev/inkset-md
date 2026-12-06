import { useMemo, useRef } from "react";
import { articleStats } from "../lib/stats";

type Props = { value: string; onChange: (value: string) => void };

export function Editor({ value, onChange }: Props) {
  const stats = useMemo(() => articleStats(value), [value]);
  const ruler = useRef<HTMLDivElement>(null);
  const lines = useMemo(() => value.split("\n").map((line, i) =>
    <div data-line={i + 1} key={i}>{line + "\u200b"}</div>
  ), [value]);
  return <section className="pane editor-pane" aria-label="Markdown 编辑器">
    <div className="pane-head"><strong><span className="md-mark" aria-hidden="true">M↓</span>Markdown</strong><small title="汉字按字、英文按词统计，不含 Markdown 标记">字数：{stats.words}{stats.minutes ? ` · 约 ${stats.minutes} 分钟读完` : ""}</small></div>
    <div className="writing-area">
      <div ref={ruler} className="line-ruler" aria-hidden="true">
        {lines}
      </div>
      <textarea onScroll={event => { if (ruler.current) ruler.current.scrollTop = event.currentTarget.scrollTop; }} aria-label="Markdown 原文" spellCheck={false} value={value}
      onChange={event => onChange(event.target.value)} placeholder="从一个标题开始……" />
    </div>
  </section>;
}
