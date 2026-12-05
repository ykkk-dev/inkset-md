import "./globals.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  icons: { icon: "/ink.svg" },
  title: "墨排 Inkset",
  description: "在浏览器中把 Markdown 排成适合微信公众号阅读的文章。",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="zh-CN"><body>{children}</body></html>;
}
