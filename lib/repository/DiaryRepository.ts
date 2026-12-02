import type { Diary, ImageRecord, Page, PageItem } from "@/lib/schema";

type Generated = "id" | "createdAt" | "updatedAt";
/** Omit that distributes over a union, so each item type keeps its own props. */
export type DistributiveOmit<T, K extends PropertyKey> = T extends unknown
  ? Omit<T, K>
  : never;

export type NewDiary = Omit<Diary, Generated>;
export type NewPage = Omit<Page, Generated>;
export type NewPageItem = DistributiveOmit<PageItem, Generated>;

export type DiaryPatch = Partial<NewDiary>;
export type PagePatch = Partial<Omit<NewPage, "diaryId">>;
export type PageItemPatch = Partial<
  DistributiveOmit<NewPageItem, "pageId" | "type">
>;

export type ImageVariant = "display" | "thumb";
export interface NewImage {
  display: Blob;
  thumb: Blob;
  width: number;
  height: number;
}

/**
 * The only storage API the UI may use (CLAUDE.md rule 2).
 * Updates merge the patch and re-validate; an invalid result throws.
 * Deletes cascade: diary → pages → items. Images are not deleted with items.
 */
export interface DiaryRepository {
  listDiaries(): Promise<Diary[]>;
  getDiary(id: string): Promise<Diary | undefined>;
  createDiary(input: NewDiary): Promise<Diary>;
  updateDiary(id: string, patch: DiaryPatch): Promise<Diary>;
  deleteDiary(id: string): Promise<void>;

  listPages(diaryId: string): Promise<Page[]>;
  createPage(input: NewPage): Promise<Page>;
  updatePage(id: string, patch: PagePatch): Promise<Page>;
  deletePage(id: string): Promise<void>;
  /** Insert or replace a page with a client-chosen id (used by editor autosave). */
  putPage(page: Page): Promise<Page>;

  listItems(pageId: string): Promise<PageItem[]>;
  createItem(input: NewPageItem): Promise<PageItem>;
  updateItem(id: string, patch: PageItemPatch): Promise<PageItem>;
  deleteItem(id: string): Promise<void>;
  /** Insert or replace an item with a client-chosen id (used by editor autosave). */
  putItem(item: PageItem): Promise<PageItem>;

  saveImage(input: NewImage): Promise<ImageRecord>;
  getImage(id: string): Promise<ImageRecord | undefined>;
  getImageBlob(id: string, variant: ImageVariant): Promise<Blob | undefined>;
  deleteImage(id: string): Promise<void>;
}

export class NotFoundError extends Error {
  constructor(kind: string, id: string) {
    super(`${kind} not found: ${id}`);
    this.name = "NotFoundError";
  }
}
