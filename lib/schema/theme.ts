import { z } from "zod";

export const hexColor = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, "Expected #rrggbb");

export const CoverMaterial = z.enum(["linen", "leather", "kraft", "solid"]);
export const PaperStyle = z.enum([
  "blank",
  "lined",
  "dotted",
  "grid",
  "kraft",
  "watercolor",
]);
export const PageSize = z.enum(["a5", "square", "landscape", "pocket"]);

/** Diary-level theme tokens (spec §5.1). Applied as CSS variables at render time. */
export const Theme = z.object({
  coverColor: hexColor,
  coverMaterial: CoverMaterial,
  paperColor: hexColor,
  paperStyle: PaperStyle,
  inkColor: hexColor,
  accentColor: hexColor,
  fontHeading: z.string().min(1),
  fontBody: z.string().min(1),
  fontHandwriting: z.string().min(1),
  fontSizeBase: z.number().min(12).max(32),
});

/** Per-page override of the diary's paper. */
export const PageBackground = z.object({
  paperStyle: PaperStyle.optional(),
  paperColor: hexColor.optional(),
});

export type CoverMaterial = z.infer<typeof CoverMaterial>;
export type PaperStyle = z.infer<typeof PaperStyle>;
export type PageSize = z.infer<typeof PageSize>;
export type Theme = z.infer<typeof Theme>;
export type PageBackground = z.infer<typeof PageBackground>;
