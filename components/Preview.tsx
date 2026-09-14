export function Preview({ html }: { html: string }) {
  return <section className="pane preview-pane" aria-label="文章预览">
    <div className="pane-head"><strong>实时预览</strong></div>
    <div className="preview-scroll"><article className="paper">
      <div dangerouslySetInnerHTML={{ __html: html }} />
    </article></div>
  </section>;
}
