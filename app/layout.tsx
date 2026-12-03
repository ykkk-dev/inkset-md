import "./globals.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  icons: { icon: (process.env.PAGES_BASE_PATH || "") + "/ink.svg" },
  title: "墨排 · 公众号排版工作台",
  description: "在浏览器中把 Markdown 排成适合微信公众号阅读的文章。",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="zh-CN"><body>{children}</body></html>;
}
