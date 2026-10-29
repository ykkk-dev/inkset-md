export function Preview({ html }: { html: string }) {
  return <section className="pane preview-pane" aria-label="文章预览">
    <div className="pane-head"><strong><span className="eye-icon" aria-hidden="true" />实时预览</strong></div>
    <div className="preview-scroll"><article className="paper">
      {html ? <div dangerouslySetInnerHTML={{ __html: html }} /> : <p className="empty">写下第一行 Markdown，这里会显示排版效果。</p>}
    </article></div>
  </section>;
}
