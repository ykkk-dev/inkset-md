"use client";

import { useState } from "react";
import { Editor } from "./Editor";
import { sample } from "../lib/sample";
import { Header } from "./Header";

export function Workbench() {
  const [source, setSource] = useState(sample);
  return <main className="workspace">
    <Header />
    <div className="controls"><h1>文稿编辑器</h1></div>
    <div className="panes"><Editor value={source} onChange={setSource} /></div>
  </main>;
}
