import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { snippets, type Snippet } from "../lib/snippets";
import { toSnippet, type CustomSnippet } from "../lib/custom-snippets";
import { useDismiss } from "./useDismiss";

type Props = {
  onInsert: (snippet: Snippet) => void;
  customs?: readonly CustomSnippet[];
  /** 把编辑器当前选中的内容存为自定义片段 */
  onSaveSelection?: () => void;
  onRemoveCustom?: (custom: CustomSnippet) => void;
};

export function InsertMenu({ onInsert, customs = [], onSaveSelection, onRemoveCustom }: Props) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const focusIndex = useRef(0);
  const menuId = useId();

  const items = () => Array.from(menu.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? []);

  useEffect(() => {
    if (!open) return;
    const list = items();
    list[focusIndex.current < 0 ? list.length - 1 : focusIndex.current]?.focus();
  }, [open]);

  useDismiss(open, root, () => setOpen(false));

  function openAt(index: number) {
    focusIndex.current = index;
    setOpen(true);
  }

  function close(restoreFocus: boolean) {
    setOpen(false);
    if (restoreFocus) trigger.current?.focus();
  }

  function remove(custom: CustomSnippet) {
    const list = items();
    const index = list.findIndex(item => item.dataset.customId === custom.id);
    onRemoveCustom?.(custom);
    // 删除后焦点留在菜单里，落到原位置的下一项
    requestAnimationFrame(() => {
      const next = items();
      next[Math.min(Math.max(index, 0), next.length - 1)]?.focus();
    });
  }

  function onTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      openAt(event.key === "ArrowUp" ? -1 : 0);
    } else if (event.key === "Escape" && open) {
      event.preventDefault();
      close(true);
    }
  }

  function onMenuKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const list = items();
    const active = document.activeElement as HTMLButtonElement;
    const current = list.indexOf(active);
    let next = -1;
    if (event.key === "ArrowDown") next = (current + 1) % list.length;
    else if (event.key === "ArrowUp") next = (current - 1 + list.length) % list.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = list.length - 1;
    else if (event.key === "Delete" || event.key === "Backspace") {
      const custom = customs.find(item => item.id === active?.dataset.customId);
      if (custom) {
        event.preventDefault();
        remove(custom);
      }
      return;
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close(true);
      return;
    } else if (event.key === "Tab") {
      close(false);
      return;
    }
    if (next >= 0) {
      event.preventDefault();
      list[next]?.focus();
    }
  }

  return <div ref={root} className="insert-menu">
    <button ref={trigger} type="button" className="insert-trigger" onMouseDown={event => event.preventDefault()} aria-haspopup="menu" aria-expanded={open}
      aria-controls={open ? menuId : undefined} aria-label="插入常用块" title="插入分割线、引用卡片、文末关注引导或自己保存的片段"
      onClick={() => open ? close(false) : openAt(0)} onKeyDown={onTriggerKeyDown}>
      插入<span className="insert-caret" aria-hidden="true">▾</span>
    </button>
    {open && <div ref={menu} id={menuId} role="menu" aria-label="常用块" className="insert-list" onKeyDown={onMenuKeyDown}>
      {snippets.map(snippet => <button key={snippet.id} type="button" role="menuitem" tabIndex={-1} onMouseDown={event => event.preventDefault()}
        className="insert-item" aria-label={`插入${snippet.label}`} title={snippet.hint}
        onClick={() => { setOpen(false); onInsert(snippet); }}>
        <span>{snippet.label}</span>
        <small aria-hidden="true">{snippet.hint}</small>
      </button>)}
      {customs.length > 0 && <div role="group" aria-label="我的片段" className="insert-group">
        <div className="insert-group-title" aria-hidden="true">我的片段</div>
        {customs.map(custom => {
          const snippet = toSnippet(custom);
          return <div key={custom.id} className="insert-custom">
            <button type="button" role="menuitem" tabIndex={-1} data-custom-id={custom.id} onMouseDown={event => event.preventDefault()}
              className="insert-item" aria-label={`插入片段${custom.label}`} aria-keyshortcuts="Delete" title={`${snippet.hint}（按 Delete 删除）`}
              onClick={() => { setOpen(false); onInsert(snippet); }}>
              <span>{custom.label}</span>
              <small aria-hidden="true">{snippet.hint}</small>
            </button>
            <button type="button" tabIndex={-1} className="insert-remove" onMouseDown={event => event.preventDefault()}
              aria-label={`删除片段${custom.label}`} title="删除这个片段" onClick={() => remove(custom)}>×</button>
          </div>;
        })}
      </div>}
      {onSaveSelection && <button type="button" role="menuitem" tabIndex={-1} onMouseDown={event => event.preventDefault()}
        className="insert-item insert-save" aria-label="把选中内容存为片段" title="把编辑器里选中的内容保存为常用片段，只存在本机浏览器"
        onClick={() => { setOpen(false); onSaveSelection(); }}>
        <span>＋ 把选中内容存为片段</span>
        <small aria-hidden="true">只保存在本机浏览器</small>
      </button>}
    </div>}
  </div>;
}
