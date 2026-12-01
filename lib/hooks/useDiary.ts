import { useCallback, useEffect, useState } from "react";
import type { Diary, Page, PageItem, Theme } from "@/lib/schema";
import { getRepository } from "@/lib/repository";
import { ensureSampleDiary } from "@/lib/seed/sampleDiary";

export interface PageWithItems {
  page: Page;
  items: PageItem[];
}

type DiaryState =
  | { status: "loading" }
  | { status: "missing" }
  | { status: "error" }
  | {
      status: "ready";
      diary: Diary;
      pages: PageWithItems[];
      imageUrls: Record<string, string>;
    };

/** Loads a diary with its pages, items and photo URLs. */
export function useDiary(id: string) {
  const [state, setState] = useState<DiaryState>({ status: "loading" });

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
      const pages = await Promise.all(
        (await repo.listPages(id)).map(async (page) => ({
          page,
          items: await repo.listItems(page.id),
        })),
      );

      const imageIds = new Set(
        pages.flatMap(({ items }) =>
          items.flatMap((i) => (i.type === "photo" ? [i.props.imageId] : [])),
        ),
      );
      const imageUrls: Record<string, string> = {};
      for (const imageId of imageIds) {
        const blob = await repo.getImageBlob(imageId, "display");
        if (blob) {
          const url = URL.createObjectURL(blob);
          urls.push(url);
          imageUrls[imageId] = url;
        }
      }

      if (cancelled) {
        urls.forEach((url) => URL.revokeObjectURL(url));
        return;
      }
      setState({ status: "ready", diary, pages, imageUrls });
    })().catch((error: unknown) => {
      console.error(error);
      if (!cancelled) setState({ status: "error" });
    });

    return () => {
      cancelled = true;
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [id]);

  /** Applies a theme immediately, then saves it. */
  const setTheme = useCallback(
    async (theme: Theme) => {
      setState((s) =>
        s.status === "ready" ? { ...s, diary: { ...s.diary, theme } } : s,
      );
      await getRepository().updateDiary(id, { theme });
    },
    [id],
  );

  return { state, setTheme };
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
