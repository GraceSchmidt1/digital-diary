import type { SupabaseClient } from "@supabase/supabase-js";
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

const BUCKET = "photos";

/** Postgres returns "…+00:00" with microseconds; the schema wants ISO "…Z". */
const iso = (value: unknown) => new Date(String(value)).toISOString();

type Row = Record<string, unknown>;

export const toDiary = (r: Row) =>
  Diary.parse({
    id: r.id,
    title: r.title,
    subtitle: r.subtitle,
    theme: r.theme,
    pageSize: r.page_size,
    cover: r.cover,
    sortOrder: r.sort_order,
    shareToken: r.share_token,
    createdAt: iso(r.created_at),
    updatedAt: iso(r.updated_at),
  });

const fromDiary = (d: Diary) => ({
  id: d.id,
  title: d.title,
  subtitle: d.subtitle,
  theme: d.theme,
  page_size: d.pageSize,
  cover: d.cover,
  sort_order: d.sortOrder,
  share_token: d.shareToken,
  created_at: d.createdAt,
  updated_at: d.updatedAt,
});

export const toPage = (r: Row) =>
  Page.parse({
    id: r.id,
    diaryId: r.diary_id,
    position: r.position,
    background: r.background,
    createdAt: iso(r.created_at),
    updatedAt: iso(r.updated_at),
  });

const fromPage = (p: Page) => ({
  id: p.id,
  diary_id: p.diaryId,
  position: p.position,
  background: p.background,
  created_at: p.createdAt,
  updated_at: p.updatedAt,
});

export const toItem = (r: Row) =>
  PageItem.parse({
    id: r.id,
    pageId: r.page_id,
    type: r.type,
    x: r.x,
    y: r.y,
    w: r.w,
    h: r.h,
    rotation: r.rotation,
    z: r.z,
    props: r.props,
    createdAt: iso(r.created_at),
    updatedAt: iso(r.updated_at),
  });

const fromItem = (i: PageItem) => ({
  id: i.id,
  page_id: i.pageId,
  type: i.type,
  x: i.x,
  y: i.y,
  w: i.w,
  h: i.h,
  rotation: i.rotation,
  z: i.z,
  props: i.props,
  created_at: i.createdAt,
  updated_at: i.updatedAt,
});

/** Throws Supabase errors; returns the data otherwise. */
function check<T>(result: { data: T; error: unknown }): T {
  if (result.error) throw result.error;
  return result.data;
}

/** Signed-in repository: Postgres rows (RLS-scoped to the user) and the private `photos` bucket. */
export class SupabaseRepository implements DiaryRepository {
  constructor(
    private db: SupabaseClient,
    private userId: string,
  ) {}

  private path(imageId: string, variant: ImageVariant) {
    return `${this.userId}/${imageId}/${variant}.jpg`;
  }

  // Diaries

  async listDiaries() {
    const rows = check(
      await this.db.from("diaries").select().order("sort_order"),
    );
    return (rows ?? []).map(toDiary);
  }

  async getDiary(id: string) {
    const row = check(
      await this.db.from("diaries").select().eq("id", id).maybeSingle(),
    );
    return row ? toDiary(row) : undefined;
  }

  async createDiary(input: NewDiary) {
    const t = nowIso();
    const diary = Diary.parse({
      ...input,
      id: newId(),
      createdAt: t,
      updatedAt: t,
    });
    check(
      await this.db
        .from("diaries")
        .insert({ ...fromDiary(diary), owner_id: this.userId }),
    );
    return diary;
  }

  async updateDiary(id: string, patch: DiaryPatch) {
    const current = await this.getDiary(id);
    if (!current) throw new NotFoundError("Diary", id);
    const next = Diary.parse({ ...current, ...patch, id, updatedAt: nowIso() });
    // Only touch share_token when asked, so autosave can't race the share menu.
    const { share_token, ...row } = fromDiary(next);
    check(
      await this.db
        .from("diaries")
        .update("shareToken" in patch ? { ...row, share_token } : row)
        .eq("id", id),
    );
    return next;
  }

  async deleteDiary(id: string) {
    // Pages and items cascade in Postgres.
    check(await this.db.from("diaries").delete().eq("id", id));
  }

  // Pages

  async listPages(diaryId: string) {
    const rows = check(
      await this.db
        .from("pages")
        .select()
        .eq("diary_id", diaryId)
        .order("position"),
    );
    return (rows ?? []).map(toPage);
  }

  async createPage(input: NewPage) {
    const t = nowIso();
    const page = Page.parse({
      ...input,
      id: newId(),
      createdAt: t,
      updatedAt: t,
    });
    check(await this.db.from("pages").insert(fromPage(page)));
    return page;
  }

  async updatePage(id: string, patch: PagePatch) {
    const row = check(
      await this.db.from("pages").select().eq("id", id).maybeSingle(),
    );
    if (!row) throw new NotFoundError("Page", id);
    const next = Page.parse({
      ...toPage(row),
      ...patch,
      id,
      updatedAt: nowIso(),
    });
    check(await this.db.from("pages").update(fromPage(next)).eq("id", id));
    return next;
  }

  async deletePage(id: string) {
    check(await this.db.from("pages").delete().eq("id", id));
  }

  async putPage(page: Page) {
    const next = Page.parse({ ...page, updatedAt: nowIso() });
    check(await this.db.from("pages").upsert(fromPage(next)));
    return next;
  }

  // Items

  async listItems(pageId: string) {
    const rows = check(
      await this.db
        .from("page_items")
        .select()
        .eq("page_id", pageId)
        .order("z"),
    );
    return (rows ?? []).map(toItem);
  }

  async createItem(input: NewPageItem) {
    const t = nowIso();
    const item = PageItem.parse({
      ...input,
      id: newId(),
      createdAt: t,
      updatedAt: t,
    });
    check(await this.db.from("page_items").insert(fromItem(item)));
    return item;
  }

  async updateItem(id: string, patch: PageItemPatch) {
    const row = check(
      await this.db.from("page_items").select().eq("id", id).maybeSingle(),
    );
    if (!row) throw new NotFoundError("Item", id);
    const next = PageItem.parse({
      ...toItem(row),
      ...patch,
      id,
      updatedAt: nowIso(),
    });
    check(await this.db.from("page_items").update(fromItem(next)).eq("id", id));
    return next;
  }

  async deleteItem(id: string) {
    check(await this.db.from("page_items").delete().eq("id", id));
  }

  async putItem(item: PageItem) {
    const next = PageItem.parse({ ...item, updatedAt: nowIso() });
    check(await this.db.from("page_items").upsert(fromItem(next)));
    return next;
  }

  // Images

  async saveImage({ display, thumb, width, height }: NewImage) {
    const record = ImageRecord.parse({
      id: newId(),
      width,
      height,
      createdAt: nowIso(),
    });
    const storage = this.db.storage.from(BUCKET);
    for (const [variant, blob] of [
      ["display", display],
      ["thumb", thumb],
    ] as const) {
      check(
        await storage.upload(this.path(record.id, variant), blob, {
          contentType: blob.type || "image/jpeg",
        }),
      );
    }
    check(
      await this.db.from("images").insert({
        id: record.id,
        owner_id: this.userId,
        display_path: this.path(record.id, "display"),
        thumb_path: this.path(record.id, "thumb"),
        width,
        height,
        created_at: record.createdAt,
      }),
    );
    return record;
  }

  async getImage(id: string) {
    const row = check(
      await this.db
        .from("images")
        .select("id, width, height, created_at")
        .eq("id", id)
        .maybeSingle(),
    );
    return row
      ? ImageRecord.parse({
          id: row.id,
          width: row.width,
          height: row.height,
          createdAt: iso(row.created_at),
        })
      : undefined;
  }

  async getImageBlob(id: string, variant: ImageVariant) {
    const { data } = await this.db.storage
      .from(BUCKET)
      .download(this.path(id, variant));
    return data ?? undefined;
  }

  async deleteImage(id: string) {
    check(
      await this.db.storage
        .from(BUCKET)
        .remove([this.path(id, "display"), this.path(id, "thumb")]),
    );
    check(await this.db.from("images").delete().eq("id", id));
  }
}
