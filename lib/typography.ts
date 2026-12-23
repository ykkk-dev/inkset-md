// 正文排版设置：字号、行距与段落首行缩进。默认值与原有渲染保持一致。
export const fontSizes = [15, 16, 17, 18] as const;
export const lineHeights = [1.6, 1.78, 2] as const;

export type FontSize = (typeof fontSizes)[number];
export type LineHeight = (typeof lineHeights)[number];
export type Typography = { fontSize: FontSize; lineHeight: LineHeight; indent: boolean };

export const defaultTypography: Typography = { fontSize: 17, lineHeight: 1.78, indent: false };
export const typographyKey = "md-wechat:typography:v1";

function pick<T extends number>(options: readonly T[], value: unknown, fallback: T): T {
  return options.includes(value as T) ? (value as T) : fallback;
}

/** 逐项校验排版设置，非法或缺失的项回退到默认值。 */
export function normalizeTypography(value: unknown): Typography {
  const data = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  return {
    fontSize: pick(fontSizes, data.fontSize, defaultTypography.fontSize),
    lineHeight: pick(lineHeights, data.lineHeight, defaultTypography.lineHeight),
    indent: data.indent === true,
  };
}

export function decodeTypography(raw: string | null): Typography {
  if (!raw) return { ...defaultTypography };
  try {
    const data = JSON.parse(raw);
    if (data?.version !== 1) return { ...defaultTypography };
    return normalizeTypography(data);
  } catch {
    return { ...defaultTypography };
  }
}

export function encodeTypography(typography: Typography): string {
  return JSON.stringify({ ...normalizeTypography(typography), version: 1 });
}

export function isDefaultTypography(typography: Typography): boolean {
  return typography.fontSize === defaultTypography.fontSize
    && typography.lineHeight === defaultTypography.lineHeight
    && typography.indent === defaultTypography.indent;
}
