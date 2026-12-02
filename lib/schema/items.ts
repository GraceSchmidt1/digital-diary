import { z } from "zod";
import { hexColor } from "./theme";

/** A position or size as a fraction of the page (0–1). Never pixels. */
export const fraction = z.number().min(0).max(1);

const itemBase = z.object({
  id: z.uuid(),
  pageId: z.uuid(),
  x: fraction,
  y: fraction,
  w: fraction,
  h: fraction,
  rotation: z.number(),
  z: z.number().int(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export const PhotoProps = z.object({
  imageId: z.uuid(),
  frameId: z.string().min(1),
  /** Focus point (0–1, 0.5 = centred) and zoom (1–3) of the photo inside its frame. */
  crop: z.object({
    x: fraction,
    y: fraction,
    scale: z.number().min(1).max(3),
  }),
  flipped: z.boolean(),
  back: z.object({
    note: z.string(),
    date: z.string().optional(),
    location: z.string().optional(),
  }),
  altText: z.string().optional(),
});

export const LabelProps = z.object({
  text: z.string(),
  fontFamily: z.string().min(1),
  fontSize: z.number().positive(),
  color: hexColor,
  align: z.enum(["left", "center", "right"]),
  bold: z.boolean(),
  italic: z.boolean(),
  background: z.enum(["none", "paper", "sticky"]),
});

export const StickerProps = z.object({
  stickerId: z.string().min(1),
  color: hexColor.optional(),
});

export const TapeProps = z.object({
  pattern: z.enum(["dots", "stripes", "grid", "solid"]),
  color: hexColor,
});

export const SlotProps = z.object({});

export const PageItem = z.discriminatedUnion("type", [
  itemBase.extend({ type: z.literal("photo"), props: PhotoProps }),
  itemBase.extend({ type: z.literal("label"), props: LabelProps }),
  itemBase.extend({ type: z.literal("sticker"), props: StickerProps }),
  itemBase.extend({ type: z.literal("tape"), props: TapeProps }),
  itemBase.extend({ type: z.literal("slot"), props: SlotProps }),
]);

export type PageItem = z.infer<typeof PageItem>;
export type PageItemType = PageItem["type"];
export type PhotoProps = z.infer<typeof PhotoProps>;
export type LabelProps = z.infer<typeof LabelProps>;
export type StickerProps = z.infer<typeof StickerProps>;
export type TapeProps = z.infer<typeof TapeProps>;
