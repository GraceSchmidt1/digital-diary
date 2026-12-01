import type { PageBackground, PageSize, PaperStyle, Theme } from "@/lib/schema";

/**
 * Font sizes are stored in px as they'd appear on a page this wide.
 * At render time they become container-query units, so text scales with the page.
 */
export const REFERENCE_PAGE_WIDTH = 400;

/** Page width ÷ height for each page size (spec §5.2). */
export const PAGE_ASPECT: Record<PageSize, number> = {
  a5: 1 / 1.414,
  square: 1,
  landscape: 1.414,
  pocket: 1 / 1.6,
};

/** Font name (as stored in data) → CSS variable set by next/font in app/fonts.ts. */
const FONT_VARS: Record<string, string> = {
  Caveat: "--font-caveat",
  "Patrick Hand": "--font-patrick-hand",
  Fraunces: "--font-fraunces",
  Lora: "--font-lora",
  "Special Elite": "--font-special-elite",
};

export function fontStack(name: string, fallback = "serif"): string {
  const cssVar = FONT_VARS[name];
  return cssVar ? `var(${cssVar}), ${fallback}` : `"${name}", ${fallback}`;
}

/** px at the reference page width → container-query width units. */
export function cqw(px: number): string {
  return `${(px / REFERENCE_PAGE_WIDTH) * 100}cqw`;
}

export type CssVars = Record<`--${string}`, string>;

/** Theme tokens → CSS variables (spec §5.1). */
export function themeToCssVars(theme: Theme): CssVars {
  return {
    "--diary-cover-color": theme.coverColor,
    "--diary-cover-material": theme.coverMaterial,
    "--paper-color": theme.paperColor,
    "--paper-style": theme.paperStyle,
    "--ink-color": theme.inkColor,
    "--accent-color": theme.accentColor,
    "--font-heading": fontStack(theme.fontHeading),
    "--font-body": fontStack(theme.fontBody),
    "--font-handwriting": fontStack(theme.fontHandwriting, "cursive"),
    "--font-size-base": cqw(theme.fontSizeBase),
  };
}

/** The paper a page actually uses: its own override, else the diary theme. */
export function resolvePaper(
  theme: Theme,
  background: PageBackground | null,
): { style: PaperStyle; color: string } {
  return {
    style: background?.paperStyle ?? theme.paperStyle,
    color: background?.paperColor ?? theme.paperColor,
  };
}
