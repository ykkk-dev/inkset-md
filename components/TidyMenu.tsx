import { useEffect, useId, useRef, useState } from "react";
import { decodeTidyOptions, defaultTidyOptions, encodeTidyOptions, tidyOptionsKey, type TidyOptions } from "../lib/tidy";

type Props = {
  disabled: boolean;
  onTidy: (options: TidyOptions) => void;
};

const labels: { key: keyof TidyOptions; label: string; hint: string }[] = [
  { key: "blankLines", label: "合并多余空行", hint: "连续空行只留一个，去掉文首空行并统一文末换行" },
  { key: "spacing", label: "中英文之间补空格", hint: "在中文与英文、数字之间补上空格（盘古之白）" },
];

export function TidyMenu({ disabled, onTidy }: Props) {
  const [options, setOptions] = useState<TidyOptions>(defaultTidyOptions);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    try { setOptions(decodeTidyOptions(localStorage.getItem(tidyOptionsKey))); } catch { /* 无法读取时使用默认值 */ }
    function onStorage(event: StorageEvent) {
      if (event.key === tidyOptionsKey) setOptions(decodeTidyOptions(event.newValue));
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  function toggle(key: keyof TidyOptions) {
    const next = { ...options, [key]: !options[key] };
    setOptions(next);
    try { localStorage.setItem(tidyOptionsKey, encodeTidyOptions(next)); } catch { /* 存储不可用时只在本次生效 */ }
  }

  const nothing = !options.blankLines && !options.spacing;
  const title = nothing ? "整理项已全部关闭，请点 ▾ 至少开启一项"
    : labels.filter(item => options[item.key]).map(item => item.label).join("、") + "；代码块、行内代码与链接地址不变，可撤销";

  return <div ref={root} className="tidy-menu" role="group" aria-label="一键整理"
    onBlur={event => { if (open && !root.current?.contains(event.relatedTarget as Node)) setOpen(false); }}
    onKeyDown={event => { if (event.key === "Escape" && open) { event.preventDefault(); setOpen(false); trigger.current?.focus(); } }}>
    <button type="button" className="tidy-button" aria-label="一键整理 Markdown 原文" disabled={disabled || nothing}
      onClick={() => onTidy(options)} title={title}>整理</button>
    <button ref={trigger} type="button" className="tidy-toggle" aria-label="整理选项" title="选择整理哪些内容"
      aria-haspopup="true" aria-expanded={open} aria-controls={open ? panelId : undefined} onClick={() => setOpen(!open)}>
      <span className="insert-caret" aria-hidden="true">▾</span>
    </button>
    {open && <div id={panelId} className="tidy-panel" role="group" aria-label="整理选项">
      {labels.map(item => <label key={item.key} className="tidy-option" title={item.hint}>
        <input type="checkbox" checked={options[item.key]} onChange={() => toggle(item.key)} />
        <span>{item.label}<small>{item.hint}</small></span>
      </label>)}
    </div>}
  </div>;
}
