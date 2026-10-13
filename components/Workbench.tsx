"use client";

import { useEffect, useMemo, useState } from "react";
import { Editor } from "./Editor";
import { articleText } from "../lib/plain-text";
import { copyArticle } from "../lib/clipboard";
import { renderArticle } from "../lib/render";
import { Preview } from "./Preview";
import { presets } from "../lib/themes";
import { ThemeBar } from "./ThemeBar";
import { sample } from "../lib/sample";
import { Header } from "./Header";

export function Workbench() {
  const [source, setSource] = useState(sample);
  const [accent, setAccent] = useState<string>(presets[0].accent);
  const [pane, setPane] = useState<"edit" | "preview">("edit");
  const [notice, setNotice] = useState("");
  const html = useMemo(() => renderArticle(source, accent), [source, accent]);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 3600);
    return () => window.clearTimeout(timer);
  }, [notice]);
  async function copy() {
    try {
      await copyArticle(html, articleText(html));
      setNotice("已复制，可粘贴到公众号后台");
    } catch {
      setNotice("复制失败，请选中预览正文后手动复制");
    }
  }
  return <main className="workspace">
    <Header><button className="copy" disabled={!html}
      onClick={copy}><span className="copy-icon" aria-hidden="true" />复制到公众号</button></Header>
    <div className="controls"><h1>文稿编辑器</h1><ThemeBar accent={accent} onAccent={setAccent} /></div>
    <div className="mobile-switch" aria-label="工作区视图">
      <button aria-pressed={pane === "edit"} onClick={() => setPane("edit")}>编辑</button>
      <button aria-pressed={pane === "preview"} onClick={() => setPane("preview")}>预览</button>
    </div>
    <div className="panes" data-pane={pane}><Editor value={source} onChange={setSource} /><Preview html={html} /></div>
    <div className="notice" role="status">{notice}</div>
  </main>;
}
