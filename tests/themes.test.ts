import { expect, test } from "bun:test";
import { presets, themeTint, validAccent } from "../lib/themes";
import { renderArticle } from "../lib/render";
import { decodeDraft, encodeDraft } from "../lib/draft";

test("presets include 黛蓝 alongside the original three", () => {
  expect(presets.map(theme => theme.name)).toEqual(["松石", "朱砂", "靛青", "黛蓝"]);
});
test("preset names and colors are unique and valid", () => {
  const names = new Set(presets.map(theme => theme.name));
  const accents = new Set(presets.map(theme => theme.accent.toLowerCase()));
  expect(names.size).toBe(presets.length);
  expect(accents.size).toBe(presets.length);
  for (const theme of presets) expect(validAccent(theme.accent)).toBe(true);
});
test("黛蓝 colors headings, quotes and computes a light tint", () => {
  const dailan = presets.find(theme => theme.name === "黛蓝")!;
  const html = renderArticle("## 章节\n\n> 引文", dailan.accent);
  expect(html).toContain("color:" + dailan.accent);
  expect(html).toContain("background:" + themeTint(dailan.accent));
  expect(html).not.toContain(presets[0].accent);
});
test("a stored 黛蓝 draft keeps its accent", () => {
  const dailan = presets.find(theme => theme.name === "黛蓝")!;
  const draft = { source: "草稿", accent: dailan.accent, dark: false };
  expect(decodeDraft(encodeDraft(draft))).toEqual(draft);
});
