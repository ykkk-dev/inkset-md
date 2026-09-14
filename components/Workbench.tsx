"use client";

import { useMemo, useState } from "react";
import { Editor } from "./Editor";
import { renderArticle } from "../lib/render";
import { Preview } from "./Preview";
import { sample } from "../lib/sample";
import { Header } from "./Header";

export function Workbench() {
  const [source, setSource] = useState(sample);
  const html = useMemo(() => renderArticle(source), [source]);
  return <main className="workspace">
    <Header />
    <div className="controls"><h1>文稿编辑器</h1></div>
    <div className="panes"><Editor value={source} onChange={setSource} /><Preview html={html} /></div>
  </main>;
}
