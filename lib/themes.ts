export const presets = [
  { name: "松石", accent: "#205c39" },
  { name: "朱砂", accent: "#a34f42" },
  { name: "靛青", accent: "#305782" },
  { name: "黛蓝", accent: "#2f3a63" },
] as const;

export function themeTint(accent: string): string {
  const channels = [1, 3, 5].map(i => Math.round(parseInt(accent.slice(i, i + 2), 16) * .075 + 255 * .925));
  return "rgb(" + channels.join(",") + ")";
}

export function validAccent(value: unknown): value is string {
  return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
}
