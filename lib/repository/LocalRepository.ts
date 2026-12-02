import Dexie, { type Table } from "dexie";
import { newId, nowIso } from "@/lib/ids";
import { Diary, ImageRecord, Page, PageItem } from "@/lib/schema";
import {
  NotFoundError,
  type DiaryPatch,
  type DiaryRepository,
  type ImageVariant,
  type NewDiary,
  type NewImage,
  type NewPage,
  type NewPageItem,
  type PageItemPatch,
  type PagePatch,
} from "./DiaryRepository";

type StoredImage = ImageRecord & { display: Blob; thumb: Blob };

class DiaryDB extends Dexie {
  diaries!: Table<Diary, string>;
  pages!: Table<Page, string>;
  items!: Table<PageItem, string>;
  images!: Table<StoredImage, string>;

  constructor(name: string) {
    super(name);
    this.version(1).stores({
      diaries: "id, sortOrder",
      pages: "id, diaryId",
      items: "id, pageId",
      images: "id",
    });
  }
}

const now = nowIso;

/** Guest-mode repository backed by IndexedDB. Every read and write is validated with zod. */
export class LocalRepository implements DiaryRepository {
  private db: DiaryDB;

  constructor(dbName = "photo-diary") {
    this.db = new DiaryDB(dbName);
  }

  // Diaries

  async listDiaries() {
    const rows = await this.db.diaries.orderBy("sortOrder").toArray();
    return rows.map((r) => Diary.parse(r));
  }

  async getDiary(id: string) {
    const row = await this.db.diaries.get(id);
    return row && Diary.parse(row);
  }

  async createDiary(input: NewDiary) {
    const t = now();
    const diary = Diary.parse({
      ...input,
      id: newId(),
      createdAt: t,
      updatedAt: t,
    });
    await this.db.diaries.add(diary);
    return diary;
  }

  async updateDiary(id: string, patch: DiaryPatch) {
    const current = await this.getDiary(id);
    if (!current) throw new NotFoundError("Diary", id);
    const next = Diary.parse({ ...current, ...patch, id, updatedAt: now() });
    await this.db.diaries.put(next);
    return next;
  }

  async deleteDiary(id: string) {
    await this.db.transaction(
      "rw",
      this.db.diaries,
      this.db.pages,
      this.db.items,
      async () => {
        const pageIds = await this.db.pages
          .where("diaryId")
          .equals(id)
          .primaryKeys();
        await this.db.items.where("pageId").anyOf(pageIds).delete();
        await this.db.pages.bulkDelete(pageIds);
        await this.db.diaries.delete(id);
      },
    );
  }

  // Pages

  async listPages(diaryId: string) {
    const rows = await this.db.pages
      .where("diaryId")
      .equals(diaryId)
      .sortBy("position");
    return rows.map((r) => Page.parse(r));
  }

  async createPage(input: NewPage) {
    if (!(await this.db.diaries.get(input.diaryId))) {
      throw new NotFoundError("Diary", input.diaryId);
    }
    const t = now();
    const page = Page.parse({
      ...input,
      id: newId(),
      createdAt: t,
      updatedAt: t,
    });
    await this.db.pages.add(page);
    return page;
  }

  async updatePage(id: string, patch: PagePatch) {
    const row = await this.db.pages.get(id);
    if (!row) throw new NotFoundError("Page", id);
    const next = Page.parse({ ...row, ...patch, id, updatedAt: now() });
    await this.db.pages.put(next);
    return next;
  }

  async deletePage(id: string) {
    await this.db.transaction("rw", this.db.pages, this.db.items, async () => {
      await this.db.items.where("pageId").equals(id).delete();
      await this.db.pages.delete(id);
    });
  }

  async putPage(page: Page) {
    const next = Page.parse({ ...page, updatedAt: now() });
    await this.db.pages.put(next);
    return next;
  }

  // Items

  async listItems(pageId: string) {
    const rows = await this.db.items.where("pageId").equals(pageId).sortBy("z");
    return rows.map((r) => PageItem.parse(r));
  }

  async createItem(input: NewPageItem) {
    if (!(await this.db.pages.get(input.pageId))) {
      throw new NotFoundError("Page", input.pageId);
    }
    const t = now();
    const item = PageItem.parse({
      ...input,
      id: newId(),
      createdAt: t,
      updatedAt: t,
    });
    await this.db.items.add(item);
    return item;
  }

  async updateItem(id: string, patch: PageItemPatch) {
    const row = await this.db.items.get(id);
    if (!row) throw new NotFoundError("Item", id);
    const next = PageItem.parse({ ...row, ...patch, id, updatedAt: now() });
    await this.db.items.put(next);
    return next;
  }

  async deleteItem(id: string) {
    await this.db.items.delete(id);
  }

  async putItem(item: PageItem) {
    const next = PageItem.parse({ ...item, updatedAt: now() });
    await this.db.items.put(next);
    return next;
  }

  // Images

  async saveImage({ display, thumb, width, height }: NewImage) {
    const record = ImageRecord.parse({
      id: newId(),
      width,
      height,
      createdAt: now(),
    });
    await this.db.images.add({ ...record, display, thumb });
    return record;
  }

  async getImage(id: string) {
    const row = await this.db.images.get(id);
    if (!row) return undefined;
    const { id: rowId, width, height, createdAt } = row;
    return ImageRecord.parse({ id: rowId, width, height, createdAt });
  }

  async getImageBlob(id: string, variant: ImageVariant) {
    const row = await this.db.images.get(id);
    return row?.[variant];
  }

  async deleteImage(id: string) {
    await this.db.images.delete(id);
  }

  /** Close and delete the whole database. Used by tests. */
  async destroy() {
    await this.db.delete();
  }
}
