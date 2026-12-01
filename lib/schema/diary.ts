import { z } from "zod";
import { PageBackground, PageSize, Theme } from "./theme";

const timestamps = {
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
};

export const Cover = z.object({
  showTitle: z.boolean(),
});

export const Diary = z.object({
  id: z.uuid(),
  title: z.string().min(1),
  subtitle: z.string(),
  theme: Theme,
  pageSize: PageSize,
  cover: Cover,
  sortOrder: z.number().int(),
  shareToken: z.string().nullable(),
  ...timestamps,
});

export const Page = z.object({
  id: z.uuid(),
  diaryId: z.uuid(),
  position: z.number().int().min(0),
  background: PageBackground.nullable(),
  ...timestamps,
});

/** Image metadata. The image bytes are stored by the repository, not in this record. */
export const ImageRecord = z.object({
  id: z.uuid(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  createdAt: z.iso.datetime(),
});

export type Cover = z.infer<typeof Cover>;
export type Diary = z.infer<typeof Diary>;
export type Page = z.infer<typeof Page>;
export type ImageRecord = z.infer<typeof ImageRecord>;
