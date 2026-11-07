import { sample } from "./sample";
import { presets, validAccent } from "./themes";

export const storageKey = "md-wechat:draft:v1";
export type Draft = { source: string; accent: string; dark: boolean };
export const initialDraft: Draft = { source: sample, accent: presets[0].accent, dark: false };

export function decodeDraft(raw: string | null): Draft | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw);
    if (data?.version !== 1 || typeof data.source !== "string") return null;
    return {
      source: data.source,
      dark: data.dark === true,
      accent: validAccent(data.accent) ? data.accent : initialDraft.accent,
    };
  } catch {
    return null;
  }
}

export function encodeDraft(draft: Draft): string {
  return JSON.stringify({ ...draft, version: 1 });
}
