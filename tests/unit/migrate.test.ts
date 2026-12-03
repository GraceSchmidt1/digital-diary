import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { LocalRepository } from "@/lib/repository/LocalRepository";
import { migrateDiaries } from "@/lib/repository/migrate";
import { ensureSampleDiary } from "@/lib/seed/sampleDiary";

let guest: LocalRepository;
let cloud: LocalRepository;

beforeEach(() => {
  guest = new LocalRepository(`guest-${crypto.randomUUID()}`);
  cloud = new LocalRepository(`cloud-${crypto.randomUUID()}`);
});
afterEach(async () => {
  await guest.destroy();
  await cloud.destroy();
});

async function snapshot(repo: LocalRepository) {
  const [diary] = await repo.listDiaries();
  const pages = await repo.listPages(diary!.id);
  const items = (
    await Promise.all(pages.map((p) => repo.listItems(p.id)))
  ).flat();
  return { diary: diary!, pages, items };
}

describe("migrateDiaries", () => {
  it("copies diaries, pages, items and images with new, consistent IDs", async () => {
    await ensureSampleDiary(guest);
    const before = await snapshot(guest);

    expect(await migrateDiaries(guest, cloud)).toBe(1);
    const after = await snapshot(cloud);

    // Content is identical apart from IDs and timestamps.
    expect(after.diary.title).toBe(before.diary.title);
    expect(after.diary.theme).toEqual(before.diary.theme);
    expect(after.pages.map((p) => p.background)).toEqual(
      before.pages.map((p) => p.background),
    );
    expect(after.items).toHaveLength(before.items.length);

    // Every ID is new, and every reference points at the new rows.
    const oldIds = new Set([
      before.diary.id,
      ...before.pages.map((p) => p.id),
      ...before.items.map((i) => i.id),
    ]);
    expect(oldIds.has(after.diary.id)).toBe(false);
    const newPageIds = new Set(after.pages.map((p) => p.id));
    for (const page of after.pages) {
      expect(oldIds.has(page.id)).toBe(false);
      expect(page.diaryId).toBe(after.diary.id);
    }
    for (const item of after.items) {
      expect(oldIds.has(item.id)).toBe(false);
      expect(newPageIds.has(item.pageId)).toBe(true);
    }

    // Photos point at re-uploaded images that exist in the target, with the same bytes.
    const photos = after.items.filter((i) => i.type === "photo");
    expect(photos.length).toBeGreaterThan(0);
    const oldPhotos = before.items.filter((i) => i.type === "photo");
    for (const [i, photo] of photos.entries()) {
      const oldImageId = oldPhotos[i]!.props.imageId;
      expect(photo.props.imageId).not.toBe(oldImageId);
      const [copied, original] = await Promise.all([
        cloud.getImageBlob(photo.props.imageId, "display"),
        guest.getImageBlob(oldImageId, "display"),
      ]);
      expect(copied).toBeDefined();
      expect(await copied!.text()).toBe(await original!.text());
    }

    // The guest copy is untouched.
    expect(await snapshot(guest)).toEqual(before);
  });

  it("removes a partly copied diary when the copy fails", async () => {
    await ensureSampleDiary(guest);
    let calls = 0;
    const failing = Object.create(cloud) as LocalRepository;
    failing.createItem = (input) => {
      if (++calls === 3) throw new Error("network down");
      return cloud.createItem(input);
    };

    await expect(migrateDiaries(guest, failing)).rejects.toThrow(
      "network down",
    );
    expect(await cloud.listDiaries()).toEqual([]);
  });
});
