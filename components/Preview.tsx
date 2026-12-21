import { useState, type Ref } from "react";

export function Preview({ html, scrollRef }: { html: string; scrollRef?: Ref<HTMLDivElement> }) {
  const [narrow, setNarrow] = useState(false);
  return <section className="pane preview-pane" aria-label="文章预览">
    <div className="pane-head"><strong><span className="eye-icon" aria-hidden="true" />实时预览</strong>
      <div className="width-switch" role="group" aria-label="预览宽度">
        <button type="button" aria-label="宽屏预览" title="按宽屏宽度预览" aria-pressed={!narrow} onClick={() => setNarrow(false)}>宽屏</button>
        <button type="button" aria-label="手机宽度预览" title="按手机宽度预览" aria-pressed={narrow} onClick={() => setNarrow(true)}>手机</button>
      </div>
    </div>
    <div className="preview-scroll" ref={scrollRef}><article className="paper" data-narrow={narrow}>
      {html ? <div dangerouslySetInnerHTML={{ __html: html }} /> : <p className="empty">写下第一行 Markdown，这里会显示排版效果。</p>}
    </article></div>
  </section>;
}
