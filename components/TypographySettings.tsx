"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import {
  defaultTypography, fontSizes, isDefaultTypography, lineHeights, type Typography,
} from "../lib/typography";

type Props = {
  value: Typography;
  onChange: (patch: Partial<Typography>) => void;
};

function Choice<T extends string | number | boolean>({ name, label, options, current, format, onPick }: {
  name: string; label: string; options: readonly T[]; current: T; format: (option: T) => string; onPick: (option: T) => void;
}) {
  return <div className="typography-group" role="group" aria-label={label}>
    <span className="typography-label" aria-hidden="true">{label}</span>
    <div className="typography-options">
      {options.map(option => <button key={String(option)} type="button" data-choice={name}
        aria-pressed={current === option} aria-label={`${label} ${format(option)}`} title={`${label}设为 ${format(option)}`}
        onClick={() => onPick(option)}>{format(option)}</button>)}
    </div>
  </div>;
}

export function TypographySettings({ value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const changed = !isDefaultTypography(value);

  useEffect(() => {
    if (!open) return;
    panel.current?.querySelector<HTMLButtonElement>("button")?.focus();
    function onPointerDown(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    function onFocusIn(event: FocusEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("focusin", onFocusIn);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("focusin", onFocusIn);
    };
  }, [open]);

  function close(restoreFocus: boolean) {
    setOpen(false);
    if (restoreFocus) trigger.current?.focus();
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape" && open) {
      event.preventDefault();
      event.stopPropagation();
      close(true);
    }
  }

  return <div ref={root} className="typography-settings" onKeyDown={onKeyDown}>
    <button ref={trigger} type="button" className="typography-trigger" aria-haspopup="dialog" aria-expanded={open}
      aria-controls={open ? panelId : undefined} aria-label="正文排版设置" data-changed={changed || undefined}
      title="设置正文字号、行距与段落首行缩进" onClick={() => open ? close(false) : setOpen(true)}>
      排版<span className="insert-caret" aria-hidden="true">▾</span>
    </button>
    {open && <div ref={panel} id={panelId} role="dialog" aria-label="正文排版设置" className="typography-panel">
      <Choice name="fontSize" label="字号" options={fontSizes} current={value.fontSize}
        format={size => size + "px"} onPick={fontSize => onChange({ fontSize })} />
      <Choice name="lineHeight" label="行距" options={lineHeights} current={value.lineHeight}
        format={height => String(height)} onPick={lineHeight => onChange({ lineHeight })} />
      <Choice name="indent" label="首行缩进" options={[false, true] as const} current={value.indent}
        format={indent => indent ? "2em" : "关闭"} onPick={indent => onChange({ indent })} />
      <button type="button" className="typography-reset" disabled={!changed}
        aria-label="恢复默认排版" title="恢复默认字号 17px、行距 1.78，并关闭首行缩进"
        onClick={() => onChange({ ...defaultTypography })}>恢复默认</button>
    </div>}
  </div>;
}
