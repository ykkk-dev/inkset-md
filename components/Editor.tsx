type Props = { value: string; onChange: (value: string) => void };

export function Editor({ value, onChange }: Props) {
  return <section className="pane editor-pane" aria-label="Markdown 编辑器">
    <div className="pane-head"><strong><span className="md-mark" aria-hidden="true">M↓</span>Markdown</strong><small>字数：{Array.from(value.replace(/\s/g, "")).length}</small></div>
    <textarea aria-label="Markdown 原文" spellCheck={false} value={value}
      onChange={event => onChange(event.target.value)} placeholder="从一个标题开始……" />
  </section>;
}
