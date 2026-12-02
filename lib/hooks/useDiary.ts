import { useEffect, useState } from "react";
import type { Doc } from "@/lib/editor/operations";
import type { ImageMap } from "@/lib/images/types";
import type { Diary } from "@/lib/schema";
import { getRepository } from "@/lib/repository";
import { ensureSampleDiary } from "@/lib/seed/sampleDiary";

type DiaryDocState =
  | { status: "loading" }
  | { status: "missing" }
  | { status: "error" }
  | { status: "ready"; doc: Doc; images: ImageMap };

/** Loads a diary, its pages and items, and its photos (as object URLs). */
export function useDiaryDoc(id: string) {
  const [state, setState] = useState<DiaryDocState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    const urls: string[] = [];

    (async () => {
      const repo = getRepository();
      const diary = await repo.getDiary(id);
      if (!diary) {
        if (!cancelled) setState({ status: "missing" });
        return;
      }
      const pages = await repo.listPages(id);
      const items = (
        await Promise.all(pages.map((page) => repo.listItems(page.id)))
      ).flat();

      const images: ImageMap = {};
      for (const item of items) {
        const imageId = item.type === "photo" ? item.props.imageId : null;
        if (!imageId || images[imageId]) continue;
        const [record, blob] = await Promise.all([
          repo.getImage(imageId),
          repo.getImageBlob(imageId, "display"),
        ]);
        if (record && blob) {
          const url = URL.createObjectURL(blob);
          urls.push(url);
          images[imageId] = {
            url,
            width: record.width,
            height: record.height,
            // Only seeded placeholders are SVG; uploads are always JPEG.
            placeholder: blob.type === "image/svg+xml",
          };
        }
      }

      if (cancelled) {
        urls.forEach((url) => URL.revokeObjectURL(url));
        return;
      }
      const doc: Doc = {
        diary,
        pages,
        items: Object.fromEntries(items.map((i) => [i.id, i])),
      };
      setState({ status: "ready", doc, images });
    })().catch((error: unknown) => {
      console.error(error);
      if (!cancelled) setState({ status: "error" });
    });

    return () => {
      cancelled = true;
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [id]);

  return state;
}

/** Loads all diaries, creating the sample diary on first visit. */
export function useDiaries() {
  const [diaries, setDiaries] = useState<Diary[] | undefined>();

  useEffect(() => {
    let cancelled = false;
    const repo = getRepository();
    ensureSampleDiary(repo)
      .then(() => repo.listDiaries())
      .then((list) => {
        if (!cancelled) setDiaries(list);
      })
      .catch((error: unknown) => console.error(error));
    return () => {
      cancelled = true;
    };
  }, []);

  return diaries;
}
