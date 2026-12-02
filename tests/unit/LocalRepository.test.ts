import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { NotFoundError } from "@/lib/repository/DiaryRepository";
import { LocalRepository } from "@/lib/repository/LocalRepository";
import { newDiary, newLabel } from "./fixtures";

let repo: LocalRepository;

beforeEach(() => {
  repo = new LocalRepository(`test-${crypto.randomUUID()}`);
});
afterEach(() => repo.destroy());

const setup = async () => {
  const diary = await repo.createDiary(newDiary());
  const page = await repo.createPage({
    diaryId: diary.id,
    position: 0,
    background: null,
  });
  return { diary, page };
};

describe("diaries", () => {
  it("creates, reads, lists in sortOrder, updates and deletes", async () => {
    const b = await repo.createDiary(newDiary({ title: "B", sortOrder: 1 }));
    const a = await repo.createDiary(newDiary({ title: "A", sortOrder: 0 }));

    expect(await repo.getDiary(a.id)).toEqual(a);
    expect((await repo.listDiaries()).map((d) => d.title)).toEqual(["A", "B"]);

    const renamed = await repo.updateDiary(a.id, { title: "Renamed" });
    expect(renamed.title).toBe("Renamed");
    expect(renamed.createdAt).toBe(a.createdAt);

    await repo.deleteDiary(b.id);
    expect(await repo.getDiary(b.id)).toBeUndefined();
  });

  it("rejects invalid updates and missing ids", async () => {
    const d = await repo.createDiary(newDiary());
    await expect(repo.updateDiary(d.id, { title: "" })).rejects.toThrow();
    await expect(
      repo.updateDiary(crypto.randomUUID(), { title: "x" }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("cascades deletes to pages and items", async () => {
    const { diary, page } = await setup();
    await repo.createItem(newLabel(page.id));

    await repo.deleteDiary(diary.id);
    expect(await repo.listPages(diary.id)).toEqual([]);
    expect(await repo.listItems(page.id)).toEqual([]);
  });
});

describe("pages", () => {
  it("lists by position, updates and deletes with its items", async () => {
    const { diary, page } = await setup();
    const first = await repo.createPage({
      diaryId: diary.id,
      position: 0,
      background: null,
    });
    await repo.updatePage(page.id, {
      position: 1,
      background: { paperStyle: "grid" },
    });

    const pages = await repo.listPages(diary.id);
    expect(pages.map((p) => p.id)).toEqual([first.id, page.id]);
    expect(pages[1]?.background).toEqual({ paperStyle: "grid" });

    await repo.createItem(newLabel(page.id));
    await repo.deletePage(page.id);
    expect(await repo.listPages(diary.id)).toHaveLength(1);
    expect(await repo.listItems(page.id)).toEqual([]);
  });

  it("refuses a page for a missing diary", async () => {
    await expect(
      repo.createPage({
        diaryId: crypto.randomUUID(),
        position: 0,
        background: null,
      }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("items", () => {
  it("creates, lists by z, updates and deletes", async () => {
    const { page } = await setup();
    const top = await repo.createItem({ ...newLabel(page.id), z: 5 });
    const bottom = await repo.createItem({ ...newLabel(page.id), z: 1 });
    expect((await repo.listItems(page.id)).map((i) => i.id)).toEqual([
      bottom.id,
      top.id,
    ]);

    const moved = await repo.updateItem(top.id, { x: 0.4, rotation: 15 });
    expect(moved).toMatchObject({ x: 0.4, rotation: 15, type: "label" });

    await repo.deleteItem(top.id);
    expect(await repo.listItems(page.id)).toHaveLength(1);
  });

  it("rejects out-of-range coordinates", async () => {
    const { page } = await setup();
    const item = await repo.createItem(newLabel(page.id));
    await expect(repo.updateItem(item.id, { x: 2 })).rejects.toThrow();
    await expect(
      repo.createItem({ ...newLabel(page.id), w: 1.2 }),
    ).rejects.toThrow();
  });
});

describe("images", () => {
  it("saves metadata and blobs, then deletes", async () => {
    const display = new Blob(["display-bytes"], { type: "image/jpeg" });
    const thumb = new Blob(["thumb"], { type: "image/jpeg" });
    const img = await repo.saveImage({
      display,
      thumb,
      width: 2000,
      height: 1500,
    });

    expect(await repo.getImage(img.id)).toEqual(img);
    const stored = await repo.getImageBlob(img.id, "thumb");
    expect(await stored?.text()).toBe("thumb");

    await repo.deleteImage(img.id);
    expect(await repo.getImage(img.id)).toBeUndefined();
  });
});

describe("upserts", () => {
  it("inserts with a client id, then replaces", async () => {
    const { diary, page } = await setup();
    const t = new Date().toISOString();
    const id = crypto.randomUUID();
    const label = { ...newLabel(page.id), id, createdAt: t, updatedAt: t };

    await repo.putItem(label);
    await repo.putItem({ ...label, x: 0.7 });
    expect(await repo.listItems(page.id)).toEqual([
      expect.objectContaining({ id, x: 0.7 }),
    ]);

    const newPage = { ...page, id: crypto.randomUUID(), position: 1 };
    await repo.putPage(newPage);
    expect((await repo.listPages(diary.id)).map((p) => p.id)).toEqual([
      page.id,
      newPage.id,
    ]);
    await expect(repo.putItem({ ...label, w: 3 })).rejects.toThrow();
  });
});
