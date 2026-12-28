import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type DragEvent } from "react";
import { articleStats } from "../lib/stats";
import { cursorState, type CursorState } from "../lib/cursor";
import { gutterWidth } from "../lib/gutter";
import { ACCEPT_EXTENSIONS, downloadMarkdown, readMarkdownFile } from "../lib/markdown-file";
import { scrollRatio } from "../lib/scroll";
import { insertSnippet, type Snippet } from "../lib/snippets";
import { tidyMarkdown } from "../lib/tidy";
import { HistoryMenu } from "./HistoryMenu";
import { InsertMenu } from "./InsertMenu";
import type { Snapshot } from "../lib/history";

type Props = {
  value: string;
  onChange: (value: string) => void;
  onScrollRatio?: (ratio: number) => void;
  onNotice?: (text: string) => void;
  history: Snapshot[];
  onHistoryOpen: () => void;
  onSaveVersion: () => void;
  onRestoreVersion: (snapshot: Snapshot) => void;
  onDeleteVersion: (id: string) => void;
  onClearHistory: () => void;
  /** 导入文件覆盖当前内容之前调用，便于先记下当前内容。 */
  onBeforeImport?: (incoming: string) => void;
};

const INITIAL_CURSOR: CursorState = { line: 1, column: 1, selectedWords: 0, selectedChars: 0 };

export function Editor({ value, onChange, onScrollRatio, onNotice, history, onHistoryOpen, onSaveVersion, onRestoreVersion, onDeleteVersion, onClearHistory, onBeforeImport }: Props) {
  const stats = useMemo(() => articleStats(value), [value]);
  const ruler = useRef<HTMLDivElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const pendingSelection = useRef<{ start: number; end: number } | null>(null);
  const dragDepth = useRef(0);
  const [cursor, setCursor] = useState<CursorState>(INITIAL_CURSOR);
  const [dragging, setDragging] = useState(false);
  const rows = useMemo(() => value.split("\n"), [value]);
  const activeLine = Math.min(cursor.line, rows.length);
  const lines = useMemo(() => rows.map((line, i) =>
    <div data-line={i + 1} data-active={i + 1 === activeLine || undefined} key={i}>{line + "\u200b"}</div>
  ), [rows, activeLine]);
  useLayoutEffect(() => {
    const pending = pendingSelection.current;
    const area = textarea.current;
    if (!pending || !area) return;
    pendingSelection.current = null;
    area.focus();
    area.setSelectionRange(pending.start, pending.end);
    track(area);
  }, [value]);

  // 失焦后浏览器仍保留 textarea 的选区，据此在光标或选中处插入。
  function insertBlock(snippet: Snippet) {
    const area = textarea.current;
    if (!area) return;
    const start = area.selectionStart;
    const end = area.selectionEnd;
    const result = insertSnippet(value, start, end, snippet);
    replaceAll(area, result.text, result.selectionStart, result.selectionEnd);
    onNotice?.("已插入" + snippet.label);
  }

  function tidy() {
    const area = textarea.current;
    if (!area) return;
    const result = tidyMarkdown(value);
    if (result.text === value) {
      onNotice?.("已经很整齐，无需整理");
      return;
    }
    const caret = Math.min(area.selectionStart, result.text.length);
    replaceAll(area, result.text, caret, caret);
    const parts = [
      result.blankLines ? `删除 ${result.blankLines} 处多余空行` : "",
      result.spaces ? `补上 ${result.spaces} 处中英文空格` : "",
    ].filter(Boolean);
    onNotice?.("已整理" + (parts.length ? "：" + parts.join("，") : "换行与文末空行"));
  }

  // 用新文本替换整个原文并设置之后的选区；优先用原生插入以保留撤销记录，失败时直接更新状态
  function replaceAll(area: HTMLTextAreaElement, next: string, start: number, end: number) {
    pendingSelection.current = { start, end };
    area.focus();
    area.setSelectionRange(0, value.length);
    let inserted = false;
    try {
      inserted = document.execCommand("insertText", false, next);
    } catch {
      inserted = false;
    }
    if (!inserted || area.value !== next) onChange(next);
  }

  const track = (area: HTMLTextAreaElement) =>
    setCursor(cursorState(area.value, area.selectionStart, area.selectionEnd, area.selectionDirection));

  async function importFile(file: File | undefined) {
    if (!file) return;
    const result = await readMarkdownFile(file);
    if (!result.ok) {
      onNotice?.(result.error);
      return;
    }
    onBeforeImport?.(result.content);
    onChange(result.content);
    setCursor(INITIAL_CURSOR);
    onNotice?.(`已导入「${result.name}」`);
  }

  function handleExport() {
    if (!value.trim()) {
      onNotice?.("内容为空，无法导出");
      return;
    }
    const name = downloadMarkdown(value);
    onNotice?.(`已导出「${name}」`);
  }

  function hasFiles(event: DragEvent) {
    return Array.from(event.dataTransfer.types).includes("Files");
  }

  function onDragEnter(event: DragEvent) {
    if (!hasFiles(event)) return;
    event.preventDefault();
    dragDepth.current += 1;
    setDragging(true);
  }

  function onDragOver(event: DragEvent) {
    if (!hasFiles(event)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
  }

  function onDragLeave(event: DragEvent) {
    if (!hasFiles(event)) return;
    dragDepth.current = Math.max(0, dragDepth.current - 1);
    if (dragDepth.current === 0) setDragging(false);
  }

  function onDrop(event: DragEvent) {
    if (!hasFiles(event)) return;
    event.preventDefault();
    dragDepth.current = 0;
    setDragging(false);
    void importFile(event.dataTransfer.files[0]);
  }

  const selectionText = cursor.selectedChars > 0
    ? (cursor.selectedWords > 0 ? `已选 ${cursor.selectedWords} 字` : `已选 ${cursor.selectedChars} 字符`)
    : `共 ${rows.length} 行`;

  return <section className="pane editor-pane" aria-label="Markdown 编辑器" data-dragging={dragging || undefined}
    onDragEnter={onDragEnter} onDragOver={onDragOver} onDragLeave={onDragLeave} onDrop={onDrop}>
    <div className="pane-head">
      <strong><span className="md-mark" aria-hidden="true">M↓</span>Markdown</strong>
      <div className="pane-tools">
        <small className="editor-stats" title="汉字按字、英文按词统计，不含 Markdown 标记">字数：{stats.words}{stats.minutes ? ` · 约 ${stats.minutes} 分钟读完` : ""}</small>
        <InsertMenu onInsert={insertBlock} />
        <button type="button" className="tidy-button" aria-label="一键整理 Markdown 原文" disabled={!value.trim()} onClick={tidy}
          title="合并多余空行，在中文与英文、数字之间补空格；代码块、行内代码与链接地址不变，可撤销">整理</button>
        <HistoryMenu snapshots={history} current={value} onOpen={onHistoryOpen} onSave={onSaveVersion}
          onRestore={onRestoreVersion} onDelete={onDeleteVersion} onClear={onClearHistory} />
        <div className="file-actions" role="group" aria-label="Markdown 文件导入与导出">
          <button type="button" title="导入本地 .md 或 .txt 文件（也支持直接拖入编辑区）" aria-label="导入 Markdown 文件" onClick={() => fileInput.current?.click()}>导入</button>
          <button type="button" title="导出为 .md 文件" aria-label="导出为 Markdown 文件" disabled={!value.trim()} onClick={handleExport}>导出</button>
        </div>
        <input ref={fileInput} type="file" accept={ACCEPT_EXTENSIONS} hidden aria-hidden="true" tabIndex={-1}
          onChange={event => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = "";
            void importFile(file);
          }} />
      </div>
    </div>
    <div className="writing-area" style={{ "--gutter": `${gutterWidth(rows.length)}px` } as CSSProperties}>
      <div ref={ruler} className="line-ruler" aria-hidden="true">
        {lines}
      </div>
      <textarea ref={textarea} onScroll={event => {
        const area = event.currentTarget;
        if (ruler.current) ruler.current.scrollTop = area.scrollTop;
        onScrollRatio?.(scrollRatio(area.scrollTop, area.scrollHeight, area.clientHeight));
      }} aria-label="Markdown 原文" spellCheck={false} value={value}
      onSelect={event => track(event.currentTarget)}
      onKeyUp={event => track(event.currentTarget)}
      onClick={event => track(event.currentTarget)}
      onChange={event => { onChange(event.target.value); track(event.target); }} placeholder="从一个标题开始……" />
    </div>
    <div className="editor-status" aria-label="光标与选区状态">
      <span>第 {activeLine} 行，第 {cursor.column} 列</span>
      <span title={cursor.selectedChars > 0 ? "汉字按字、英文按词统计，不含 Markdown 标记" : undefined}>{selectionText}</span>
    </div>
  </section>;
}
