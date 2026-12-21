import { presets } from "../lib/themes";

type Props = { accent: string; onAccent: (value: string) => void };

export function ThemeBar({ accent, onAccent }: Props) {
  return <div className="theme-bar" role="group" aria-label="排版主题">
    <span className="theme-label">排版主题</span>
    {presets.map(theme => <button key={theme.name} type="button"
      aria-label={`选择${theme.name}主题`} title={`切换到${theme.name}主题`}
      aria-pressed={accent === theme.accent}
      onClick={() => onAccent(theme.accent)}>
      <i aria-hidden="true" style={{ backgroundColor: theme.accent }} />{theme.name}
    </button>)}
    <label className="custom-color">
      {presets.some(theme => theme.accent === accent)
        ? <span aria-hidden="true">☷</span>
        : <i aria-hidden="true" style={{ backgroundColor: accent }} />} 自定义
      <input type="color" aria-label="自定义主题颜色" value={accent}
        onChange={event => onAccent(event.target.value)} />
    </label>
  </div>;
}
