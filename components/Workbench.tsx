"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Editor } from "./Editor";
import { articleText } from "../lib/plain-text";
import { copyArticle } from "../lib/clipboard";
import { renderArticle } from "../lib/render";
import { scrollTopFor } from "../lib/scroll";
import { Preview } from "./Preview";
import { useDraft } from "./useDraft";
import { ThemeBar } from "./ThemeBar";
import { Header } from "./Header";

export function Workbench() {
  const { draft: { source, accent, dark }, update, status } = useDraft();
  const [pane, setPane] = useState<"edit" | "preview">("edit");
  const [copying, setCopying] = useState(false);
  const [notice, setNotice] = useState("");
  const previewScroll = useRef<HTMLDivElement>(null);
  // 长文输入时让预览渲染让位于打字，编辑器保持跟手，预览稍后跟上
  const deferredSource = useDeferredValue(source);
  const html = useMemo(() => renderArticle(deferredSource, accent), [deferredSource, accent]);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 3600);
    return () => window.clearTimeout(timer);
  }, [notice]);
  function syncPreview(ratio: number) {
    const box = previewScroll.current;
    if (box && box.clientHeight) box.scrollTop = scrollTopFor(ratio, box.scrollHeight, box.clientHeight);
  }
  async function copy() {
    setCopying(true);
    try {
      await copyArticle(html, articleText(html));
      setNotice("已复制，可粘贴到公众号后台");
    } catch {
      setNotice("复制失败，请选中预览正文后手动复制");
    } finally {
      setCopying(false);
    }
  }
  return <main className="workspace" data-dark={dark}>
    <Header><small className="save-status" role="status">
      <span aria-hidden="true">{status === "草稿已保存" ? "✓" : "·"} </span>{status}
    </small>
    <button className="mode" aria-label={dark ? "切换至浅色模式" : "切换至暗色模式"}
      onClick={() => update({ dark: !dark })}>{dark ? "☀" : "☾"}</button>
    <button className="copy" disabled={!html || copying}
      onClick={copy}><span className="copy-icon" aria-hidden="true" />复制到公众号</button></Header>
    <div className="controls"><h1>文稿编辑器</h1><ThemeBar accent={accent} onAccent={accent => update({ accent })} /></div>
    <div className="mobile-switch" aria-label="工作区视图">
      <button aria-pressed={pane === "edit"} onClick={() => setPane("edit")}>编辑</button>
      <button aria-pressed={pane === "preview"} onClick={() => setPane("preview")}>预览</button>
    </div>
    <div className="panes" data-pane={pane}>
      <Editor value={source} onChange={source => update({ source })} onScrollRatio={syncPreview} />
      <Preview html={html} scrollRef={previewScroll} />
    </div>
    <div className="notice" role="status">{notice}</div>
  </main>;
}
