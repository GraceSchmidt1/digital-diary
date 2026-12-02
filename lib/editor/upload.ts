import { isHeicFile, processImage } from "@/lib/images/process";
import { getRepository } from "@/lib/repository";
import type { EditorStore } from "@/lib/store/editorStore";
import { PAGE_ASPECT } from "@/lib/theme/tokens";
import { placePhotos, type PlacedImage, type PlaceTarget } from "./operations";

const isImage = (f: File) => f.type.startsWith("image/") || isHeicFile(f);

/**
 * Process and store photos one at a time, then place them all on the page
 * as a single undo step. Progress and errors are reported through the store.
 */
export async function uploadPhotos(
  store: EditorStore,
  files: File[],
  pageId: string,
  target: PlaceTarget = {},
) {
  const images = files.filter(isImage);
  const s = store.getState;
  if (images.length === 0) {
    if (files.length) s().setUpload(null, "Those files aren't photos.");
    return;
  }

  const placed: PlacedImage[] = [];
  const failed: string[] = [];
  s().setUpload({ done: 0, total: images.length }, null);

  for (const [i, file] of images.entries()) {
    try {
      const processed = await processImage(file);
      const record = await getRepository().saveImage(processed);
      const { width, height } = processed;
      s().addImage(record.id, {
        url: URL.createObjectURL(processed.display),
        width,
        height,
      });
      placed.push({ imageId: record.id, width, height });
    } catch (error) {
      console.error(error);
      failed.push(file.name);
    }
    s().setUpload({ done: i + 1, total: images.length });
  }

  if (placed.length) {
    const aspect = PAGE_ASPECT[s().doc.diary.pageSize];
    let ids: string[] = [];
    s().commit((d) => {
      ids = placePhotos(d, pageId, placed, aspect, target);
    });
    const last = ids.at(-1);
    if (last) s().select(last);
  }
  s().setUpload(
    null,
    failed.length ? `Couldn't add ${failed.join(", ")}.` : null,
  );
}
