import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { presets, themeTint } from "../lib/themes";
import { articleStyles } from "../lib/styles";

const root = join(import.meta.dir, "..");

function parseColor(color: string): [number, number, number] {
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color.trim());
  if (hex) {
    const raw = hex[1].length === 3 ? hex[1].split("").map(c => c + c).join("") : hex[1];
    return [parseInt(raw.slice(0, 2), 16), parseInt(raw.slice(2, 4), 16), parseInt(raw.slice(4, 6), 16)];
  }
  const rgb = /^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/i.exec(color.trim());
  if (rgb) return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])];
  throw new Error("Unsupported color: " + color);
}

function contrastRatio(fg: string, bg: string): number {
  const luminance = (rgb: [number, number, number]) => {
    const [r, g, b] = rgb.map(v => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const l1 = luminance(parseColor(fg));
  const l2 = luminance(parseColor(bg));
  const [hi, lo] = l1 > l2 ? [l1, l2] : [l2, l1];
  return (hi + 0.05) / (lo + 0.05);
}

function extractColor(style: string): string {
  const match = /(?:^|;)color:(#[0-9a-f]{3,6})/i.exec(style);
  if (!match) throw new Error("Missing color in style: " + style);
  return match[1];
}

test("all preset themes meet WCAG AA contrast on white and quote tint", () => {
  for (const theme of presets) {
    expect(contrastRatio(theme.accent, "#ffffff")).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(theme.accent, themeTint(theme.accent))).toBeGreaterThanOrEqual(4.5);
  }
});

test("article body and figcaption colors meet WCAG AA contrast on white", () => {
  const styles = articleStyles();
  expect(contrastRatio(extractColor(styles.section), "#ffffff")).toBeGreaterThanOrEqual(4.5);
  expect(contrastRatio(extractColor(styles.figcaption), "#ffffff")).toBeGreaterThanOrEqual(4.5);
});

test("UI palette colors in globals.css meet WCAG AA contrast in light and dark modes", () => {
  const css = readFileSync(join(root, "app/globals.css"), "utf8");
  const lightBlock = /:root\s*\{([^}]+)\}/.exec(css)?.[1] ?? "";
  const darkBlock = /\.workspace\[data-dark="true"\]\s*\{([^}]+)\}/.exec(css)?.[1] ?? "";
  const pick = (block: string, name: string) => {
    const match = new RegExp(name + ":\\s*(#[0-9a-f]{3,6})", "i").exec(block);
    if (!match) throw new Error("Missing " + name);
    return match[1];
  };
  const emptyColor = /\.empty\s*\{[^}]*color:\s*(#[0-9a-f]{3,6})/i.exec(css)?.[1];
  const darkSaveIcon = /\.workspace\[data-dark="true"\]\s+\.save-status\s+span\s*\{[^}]*color:\s*(#[0-9a-f]{3,6})/i.exec(css)?.[1];
  expect(emptyColor).toBeDefined();
  expect(darkSaveIcon).toBeDefined();

  // Light mode
  expect(contrastRatio(pick(lightBlock, "--ink"), pick(lightBlock, "--surface"))).toBeGreaterThanOrEqual(4.5);
  expect(contrastRatio(pick(lightBlock, "--muted"), pick(lightBlock, "--surface"))).toBeGreaterThanOrEqual(4.5);
  expect(contrastRatio(pick(lightBlock, "--muted"), pick(lightBlock, "--panel-bar"))).toBeGreaterThanOrEqual(4.5);
  expect(contrastRatio("#ffffff", pick(lightBlock, "--green"))).toBeGreaterThanOrEqual(4.5);
  expect(contrastRatio(pick(lightBlock, "--focus"), pick(lightBlock, "--surface"))).toBeGreaterThanOrEqual(4.5);
  expect(contrastRatio(emptyColor!, "#ffffff")).toBeGreaterThanOrEqual(4.5);

  // Dark mode
  const darkSurface = pick(darkBlock, "--surface");
  const darkBar = pick(darkBlock, "--panel-bar");
  expect(contrastRatio(pick(darkBlock, "--ink"), darkSurface)).toBeGreaterThanOrEqual(4.5);
  expect(contrastRatio(pick(darkBlock, "--muted"), darkSurface)).toBeGreaterThanOrEqual(4.5);
  expect(contrastRatio(pick(darkBlock, "--muted"), darkBar)).toBeGreaterThanOrEqual(4.5);
  expect(contrastRatio("#ffffff", pick(darkBlock, "--green"))).toBeGreaterThanOrEqual(4.5);
  expect(contrastRatio(pick(darkBlock, "--focus"), darkSurface)).toBeGreaterThanOrEqual(4.5);
  expect(contrastRatio(darkSaveIcon!, darkSurface)).toBeGreaterThanOrEqual(4.5);
});

test("every button in components explicitly sets type=button and aria-label", () => {
  for (const name of ["Editor.tsx", "HistoryMenu.tsx", "Preview.tsx", "ThemeBar.tsx", "TypographySettings.tsx", "Workbench.tsx"]) {
    const src = readFileSync(join(root, "components", name), "utf8");
    const buttons = src.match(/<button\b[^>]*>/g) ?? [];
    expect(buttons.length).toBeGreaterThan(0);
    for (const tag of buttons) {
      expect(tag).toContain('type="button"');
      expect(tag).toContain("aria-label=");
    }
  }
});
