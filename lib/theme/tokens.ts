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

/** The curated diary fonts (spec §5.4): name as stored in data → next/font CSS variable (app/fonts.ts). */
export const FONTS = {
  Caveat: { cssVar: "--font-caveat", fallback: "cursive", kind: "Handwriting" },
  "Patrick Hand": {
    cssVar: "--font-patrick-hand",
    fallback: "cursive",
    kind: "Handwriting",
  },
  Kalam: { cssVar: "--font-kalam", fallback: "cursive", kind: "Handwriting" },
  Fraunces: { cssVar: "--font-fraunces", fallback: "serif", kind: "Heading" },
  "Playfair Display": {
    cssVar: "--font-playfair",
    fallback: "serif",
    kind: "Heading",
  },
  Lora: { cssVar: "--font-lora", fallback: "serif", kind: "Body" },
  Inter: { cssVar: "--font-inter", fallback: "sans-serif", kind: "Body" },
  "Special Elite": {
    cssVar: "--font-special-elite",
    fallback: "monospace",
    kind: "Typewriter",
  },
} as const satisfies Record<
  string,
  { cssVar: string; fallback: string; kind: string }
>;

export const FONT_NAMES = Object.keys(FONTS) as (keyof typeof FONTS)[];

export function fontStack(name: string): string {
  const font = FONTS[name as keyof typeof FONTS];
  return font ? `var(${font.cssVar}), ${font.fallback}` : `"${name}", serif`;
}

/** Label sizes are stored as if the base text size were this; the theme's base scales them. */
export const BASE_FONT_SIZE = 16;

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
    "--font-handwriting": fontStack(theme.fontHandwriting),
    "--font-size-base": cqw(theme.fontSizeBase),
    "--font-scale": String(theme.fontSizeBase / BASE_FONT_SIZE),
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
