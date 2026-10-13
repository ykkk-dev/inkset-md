import { presets } from "../lib/themes";

type Props = { accent: string; onAccent: (value: string) => void };

export function ThemeBar({ accent, onAccent }: Props) {
  return <div className="theme-bar" role="group" aria-label="排版主题">
    <span className="theme-label">排版主题</span>
    {presets.map(theme => <button key={theme.name} aria-pressed={accent === theme.accent}
      onClick={() => onAccent(theme.accent)}>
      <i aria-hidden="true" style={{ backgroundColor: theme.accent }} />{theme.name}
    </button>)}
  </div>;
}
