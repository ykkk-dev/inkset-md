import type { ReactNode } from "react";

export function Header({ children }: { children?: ReactNode }) {
  return <header className="topbar">
    <div className="identity"><span className="seal" aria-hidden="true">墨</span>
      <strong>墨排</strong><span className="subtitle">公众号排版工作台</span>
    </div>
    <div className="actions">{children}</div>
  </header>;
}
