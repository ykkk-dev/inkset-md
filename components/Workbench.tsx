"use client";

import { useMemo, useState } from "react";
import { Editor } from "./Editor";
import { articleText } from "../lib/plain-text";
import { copyArticle } from "../lib/clipboard";
import { renderArticle } from "../lib/render";
import { Preview } from "./Preview";
import { sample } from "../lib/sample";
import { Header } from "./Header";

export function Workbench() {
  const [source, setSource] = useState(sample);
  const [pane, setPane] = useState<"edit" | "preview">("edit");
  const html = useMemo(() => renderArticle(source), [source]);
  return <main className="workspace">
    <Header><button className="copy" disabled={!html}
      onClick={() => void copyArticle(html, articleText(html))}>复制到公众号</button></Header>
    <div className="controls"><h1>文稿编辑器</h1></div>
    <div className="mobile-switch" aria-label="工作区视图">
      <button aria-pressed={pane === "edit"} onClick={() => setPane("edit")}>编辑</button>
      <button aria-pressed={pane === "preview"} onClick={() => setPane("preview")}>预览</button>
    </div>
    <div className="panes" data-pane={pane}><Editor value={source} onChange={setSource} /><Preview html={html} /></div>
  </main>;
}
