"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Editor } from "./Editor";
import { articleText } from "../lib/plain-text";
import { copyArticle } from "../lib/clipboard";
import { renderArticle } from "../lib/render";
import { scrollTopFor } from "../lib/scroll";
import { matchShortcut } from "../lib/shortcuts";
import { Preview } from "./Preview";
import { useDraft } from "./useDraft";
import { ThemeBar } from "./ThemeBar";
import { Header } from "./Header";
import { TypographySettings } from "./TypographySettings";
import { useTypography } from "./useTypography";
import { useHistory } from "./useHistory";
import type { Snapshot } from "../lib/history";

export function Workbench() {
  const { draft: { source, accent, dark }, update, saveNow, status } = useDraft();
  const { typography, updateTypography } = useTypography();
  const history = useHistory(source);
  const [pane, setPane] = useState<"edit" | "preview">("edit");
  const [copying, setCopying] = useState(false);
  const [notice, setNotice] = useState("");
  const noticeTimer = useRef<number | undefined>(undefined);
  const previewScroll = useRef<HTMLDivElement>(null);
  // 长文输入时让预览渲染让位于打字，编辑器保持跟手，预览稍后跟上
  const deferredSource = useDeferredValue(source);
  const html = useMemo(() => renderArticle(deferredSource, accent, typography), [deferredSource, accent, typography]);

  function showNotice(text: string) {
    window.clearTimeout(noticeTimer.current);
    setNotice(text);
    noticeTimer.current = window.setTimeout(() => setNotice(""), 3600);
  }

  useEffect(() => () => window.clearTimeout(noticeTimer.current), []);

  function saveVersion() {
    showNotice(history.saveVersion().message);
  }

  function beforeImport(incoming: string) {
    // 导入会覆盖当前内容，先把当前内容记入历史
    if (source.trim() && source !== incoming) history.capture(source, "import");
  }

  function restoreVersion(snapshot: Snapshot) {
    const outcome = history.prepareRestore(snapshot);
    if (!outcome.ok) {
      showNotice(outcome.message);
      return;
    }
    history.markEdited();
    update({ source: snapshot.source });
    setPane("edit");
    showNotice(outcome.message);
  }

  function syncPreview(ratio: number) {
    const box = previewScroll.current;
    if (box && box.clientHeight) box.scrollTop = scrollTopFor(ratio, box.scrollHeight, box.clientHeight);
  }

  async function copy() {
    if (copying) return;
    const latestHtml = deferredSource === source ? html : renderArticle(source, accent, typography);
    if (!latestHtml) {
      showNotice("内容为空，无法复制");
      return;
    }
    setCopying(true);
    try {
      await copyArticle(latestHtml, articleText(latestHtml));
      showNotice("已复制，可粘贴到公众号后台");
    } catch {
      showNotice("复制失败，请选中预览正文后手动复制");
    } finally {
      setCopying(false);
    }
  }

  const actions = useRef({ save: () => {}, copy: () => {} });
  actions.current = {
    save() {
      const saved = saveNow();
      // 快捷键保存时顺带记一份历史版本（空白或与最近一份相同的内容会自动跳过）
      const version = source.trim() ? history.capture(source, "save") : { added: false, stored: true };
      if (!saved) showNotice("保存失败，本地存储不可用");
      else showNotice(version.added && version.stored ? "已保存到本地草稿，并记录历史版本" : "已保存到本地草稿");
    },
    copy() {
      void copy();
    },
  };

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const action = matchShortcut(event);
      if (!action) return;
      event.preventDefault();
      if (event.repeat) return;
      actions.current[action]();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return <main className="workspace" data-dark={dark}>
    <Header><small className="save-status" role="status" aria-live="polite" title="草稿自动保存到本地，也可按 Ctrl/Cmd+S 立即保存">
      <span aria-hidden="true">{status === "草稿已保存" ? "✓" : "·"} </span>{status}
    </small>
    <button type="button" className="mode" aria-pressed={dark}
      aria-label={dark ? "切换至浅色模式" : "切换至暗色模式"}
      title={dark ? "切换至浅色模式" : "切换至暗色模式"}
      onClick={() => update({ dark: !dark })}>{dark ? "☀" : "☾"}</button>
    <button type="button" className="copy" disabled={!html || copying}
      aria-busy={copying || undefined}
      aria-label={copying ? "正在复制到公众号" : "复制到公众号"}
      title="复制到公众号（Ctrl/Cmd+Shift+C）"
      aria-keyshortcuts="Control+Shift+C Meta+Shift+C"
      onClick={copy}><span className="copy-icon" aria-hidden="true" />复制到公众号</button></Header>
    <div className="controls"><h1>文稿编辑器</h1><div className="controls-tools"><ThemeBar accent={accent} onAccent={accent => update({ accent })} />
      <TypographySettings value={typography} onChange={updateTypography} /></div></div>
    <div className="mobile-switch" role="group" aria-label="工作区视图">
      <button type="button" aria-label="切换到编辑视图" aria-pressed={pane === "edit"} onClick={() => setPane("edit")}>编辑</button>
      <button type="button" aria-label="切换到预览视图" aria-pressed={pane === "preview"} onClick={() => setPane("preview")}>预览</button>
    </div>
    <div className="panes" data-pane={pane}>
      <Editor value={source} onChange={source => { history.markEdited(); update({ source }); }} onScrollRatio={syncPreview} onNotice={showNotice}
        history={history.snapshots} onHistoryOpen={history.reload} onSaveVersion={saveVersion}
        onRestoreVersion={restoreVersion} onDeleteVersion={id => showNotice(history.remove(id).message)}
        onClearHistory={() => showNotice(history.clear().message)} onBeforeImport={beforeImport} />
      <Preview html={html} scrollRef={previewScroll} />
    </div>
    <div className="notice" role="status" aria-live="polite" aria-atomic="true">{notice}</div>
  </main>;
}
