import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { snippets, type Snippet } from "../lib/snippets";

type Props = {
  onInsert: (snippet: Snippet) => void;
};

export function InsertMenu({ onInsert }: Props) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const focusIndex = useRef(0);
  const menuId = useId();

  const items = () => Array.from(menu.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? []);

  useEffect(() => {
    if (!open) return;
    items()[focusIndex.current]?.focus();
    function onPointerDown(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  function openAt(index: number) {
    focusIndex.current = index;
    setOpen(true);
  }

  function close(restoreFocus: boolean) {
    setOpen(false);
    if (restoreFocus) trigger.current?.focus();
  }

  function onTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      openAt(event.key === "ArrowUp" ? snippets.length - 1 : 0);
    } else if (event.key === "Escape" && open) {
      event.preventDefault();
      close(true);
    }
  }

  function onMenuKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const list = items();
    const current = list.indexOf(document.activeElement as HTMLButtonElement);
    let next = -1;
    if (event.key === "ArrowDown") next = (current + 1) % list.length;
    else if (event.key === "ArrowUp") next = (current - 1 + list.length) % list.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = list.length - 1;
    else if (event.key === "Escape") {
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
      aria-controls={open ? menuId : undefined} aria-label="插入常用块" title="插入分割线、引用卡片或文末关注引导"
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
    </div>}
  </div>;
}
