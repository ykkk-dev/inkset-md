import { expect, test } from "bun:test";
import { decodeDraft, encodeDraft, initialDraft } from "../lib/draft";

test("round-trip keeps an intentionally blank article", () => {
  const empty = { source: "", accent: "#123abc", dark: true };
  expect(decodeDraft(encodeDraft(empty))).toEqual(empty);
});
test("invalid or unknown stored documents do not replace the sample", () => {
  for (const raw of [null, "{", "null", "[]", '{"version":2,"source":"文稿"}', '{"version":1,"source":5}']) {
    expect(decodeDraft(raw)).toBeNull();
  }
});
test("older drafts remain readable after adding color mode", () => {
  const result = decodeDraft('{"version":1,"source":"草稿","accent":10}');
  expect(result).toEqual({ ...initialDraft, source: "草稿" });
});
