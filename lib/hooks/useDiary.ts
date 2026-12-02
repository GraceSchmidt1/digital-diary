import { useEffect, useState } from "react";
import type { Doc } from "@/lib/editor/operations";
import type { Diary } from "@/lib/schema";
import { getRepository } from "@/lib/repository";
import { ensureSampleDiary } from "@/lib/seed/sampleDiary";

type DiaryDocState =
  | { status: "loading" }
  | { status: "missing" }
  | { status: "error" }
  | { status: "ready"; doc: Doc; imageUrls: Record<string, string> };

/** Loads a diary, its pages and items, and object URLs for its photos. */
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

      const imageUrls: Record<string, string> = {};
      for (const item of items) {
        if (item.type !== "photo" || imageUrls[item.props.imageId]) continue;
        const blob = await repo.getImageBlob(item.props.imageId, "display");
        if (blob) {
          const url = URL.createObjectURL(blob);
          urls.push(url);
          imageUrls[item.props.imageId] = url;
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
      setState({ status: "ready", doc, imageUrls });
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
