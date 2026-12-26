"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import {
  HISTORY_LIMIT, formatSnapshotTime, reasonLabels, relativeSnapshotTime, snapshotTitle, snapshotWords, type Snapshot,
} from "../lib/history";

type Props = {
  snapshots: Snapshot[];
  current: string;
  onOpen: () => void;
  onSave: () => void;
  onRestore: (snapshot: Snapshot) => void;
  onDelete: (id: string) => void;
  onClear: () => void;
};

export function HistoryMenu({ snapshots, current, onOpen, onSave, onRestore, onDelete, onClear }: Props) {
  const [open, setOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const unchanged = !current.trim() || snapshots[0]?.source === current;

  useEffect(() => {
    if (!open) return;
    panel.current?.querySelector<HTMLButtonElement>("button")?.focus();
    const tick = window.setInterval(() => setNow(Date.now()), 30 * 1000);
    function onPointerDown(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    function onFocusIn(event: FocusEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("focusin", onFocusIn);
    return () => {
      window.clearInterval(tick);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("focusin", onFocusIn);
    };
  }, [open]);

  // 删除某一项后，该项按钮随之消失，把焦点留在面板内
  const refocus = useRef(false);
  useEffect(() => {
    if (!refocus.current || !open) return;
    refocus.current = false;
    const next = panel.current?.querySelector<HTMLButtonElement>(".history-restore:not(:disabled)")
      ?? panel.current?.querySelector<HTMLButtonElement>("button");
    next?.focus();
  }, [snapshots, open]);

  function close(restoreFocus: boolean) {
    setOpen(false);
    setConfirmClear(false);
    if (restoreFocus) trigger.current?.focus();
  }

  function toggle() {
    if (open) {
      close(false);
      return;
    }
    onOpen();
    setNow(Date.now());
    setConfirmClear(false);
    setOpen(true);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape" && open) {
      event.preventDefault();
      event.stopPropagation();
      close(true);
    }
  }

  return <div ref={root} className="history-menu" onKeyDown={onKeyDown}>
    <button ref={trigger} type="button" className="history-trigger" aria-haspopup="dialog" aria-expanded={open}
      aria-controls={open ? panelId : undefined} aria-label="草稿历史版本" title={`查看最近 ${HISTORY_LIMIT} 份历史版本，可恢复或删除`}
      onClick={toggle}>
      历史<span className="insert-caret" aria-hidden="true">▾</span>
    </button>
    {open && <div ref={panel} id={panelId} role="dialog" aria-label="草稿历史版本" className="history-panel">
      <div className="history-head">
        <strong>历史版本{snapshots.length ? <small>（{snapshots.length}/{HISTORY_LIMIT}）</small> : null}</strong>
        <div className="history-head-actions">
          <button type="button" className="history-save" disabled={unchanged}
            aria-label="保存当前内容为历史版本" title={unchanged ? "当前内容为空或与最近一份版本相同" : "把当前内容保存为一份历史版本"}
            onClick={onSave}>保存版本</button>
          {snapshots.length > 0 && !confirmClear && <button type="button" className="history-clear"
            aria-label="清空全部历史版本" title="清空全部历史版本" onClick={() => setConfirmClear(true)}>清空</button>}
        </div>
      </div>
      {confirmClear && <div className="history-confirm" role="group" aria-label="确认清空历史版本">
        <span>清空全部历史版本？</span>
        <button type="button" className="history-danger" aria-label="确认清空全部历史版本" onClick={() => { setConfirmClear(false); onClear(); }}>确认清空</button>
        <button type="button" aria-label="取消清空历史版本" onClick={() => setConfirmClear(false)}>取消</button>
      </div>}
      {snapshots.length === 0
        ? <p className="history-empty">暂无历史版本。按 Ctrl/Cmd+S 保存、导入文件或点击「保存版本」时会记录；写作停顿后也会每隔至少 5 分钟自动记录一份。</p>
        : <ul className="history-list" aria-label="已保存的历史版本">
          {snapshots.map(snapshot => {
            const title = snapshotTitle(snapshot.source);
            const same = snapshot.source === current;
            return <li key={snapshot.id} className="history-item" data-current={same || undefined}>
              <div className="history-info">
                <span className="history-title" title={title}>{title}</span>
                <small className="history-meta">
                  <time dateTime={new Date(snapshot.savedAt).toISOString()} title={formatSnapshotTime(snapshot.savedAt)}>{relativeSnapshotTime(snapshot.savedAt, now)}</time>
                  {" · "}{snapshotWords(snapshot.source)} 字 · {reasonLabels[snapshot.reason]}{same ? " · 当前内容" : ""}
                </small>
              </div>
              <div className="history-item-actions">
                <button type="button" className="history-restore" disabled={same}
                  aria-label={`恢复版本：${title}（${formatSnapshotTime(snapshot.savedAt)}）`}
                  title={same ? "当前内容已是该版本" : "恢复到该版本，当前内容会先记入历史"}
                  onClick={() => { close(true); onRestore(snapshot); }}>恢复</button>
                <button type="button" className="history-delete"
                  aria-label={`删除版本：${title}（${formatSnapshotTime(snapshot.savedAt)}）`} title="删除该版本"
                  onClick={() => { refocus.current = true; onDelete(snapshot.id); }}>删除</button>
              </div>
            </li>;
          })}
        </ul>}
      <p className="history-foot">最多保留最近 {HISTORY_LIMIT} 份，仅保存在本浏览器。</p>
    </div>}
  </div>;
}
