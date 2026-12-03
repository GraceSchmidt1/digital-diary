import type { DiaryRepository } from "./DiaryRepository";

/**
 * Copies every diary from one repository to another (guest → cloud after sign-in).
 * Everything gets a new ID; pages, items and photo image IDs are remapped to match.
 * The source is left untouched. A diary that fails partway is removed from the target.
 */
export async function migrateDiaries(
  from: DiaryRepository,
  to: DiaryRepository,
): Promise<number> {
  const images = new Map<string, string>(); // old image id → new image id

  async function copyImage(oldId: string): Promise<string | undefined> {
    const cached = images.get(oldId);
    if (cached) return cached;
    const [record, display, thumb] = await Promise.all([
      from.getImage(oldId),
      from.getImageBlob(oldId, "display"),
      from.getImageBlob(oldId, "thumb"),
    ]);
    if (!record || !display || !thumb) return undefined;
    const { id } = await to.saveImage({
      display,
      thumb,
      width: record.width,
      height: record.height,
    });
    images.set(oldId, id);
    return id;
  }

  const diaries = await from.listDiaries();
  for (const diary of diaries) {
    const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = diary;
    const copy = await to.createDiary({ ...rest, shareToken: null });
    try {
      for (const page of await from.listPages(diary.id)) {
        const newPage = await to.createPage({
          diaryId: copy.id,
          position: page.position,
          background: page.background,
        });
        for (const item of await from.listItems(page.id)) {
          const { id: _i, createdAt: _ic, updatedAt: _iu, ...fields } = item;
          if (fields.type === "photo") {
            const imageId = await copyImage(fields.props.imageId);
            if (!imageId) continue; // photo bytes missing: skip the item
            fields.props = { ...fields.props, imageId };
          }
          await to.createItem({ ...fields, pageId: newPage.id });
        }
      }
    } catch (error) {
      await to.deleteDiary(copy.id).catch(() => {});
      throw error;
    }
  }
  return diaries.length;
}
