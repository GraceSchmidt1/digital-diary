"use client";

import { useMemo } from "react";
import type { Page } from "@/lib/schema";
import { pageItems } from "@/lib/editor/operations";
import { PageRenderer } from "@/components/diary/PageRenderer";
import { useEditor, useEditorContext } from "./EditorContext";
import { SelectionLayer } from "./SelectionLayer";

/** A page in Edit mode: the shared PageRenderer with a selection layer on top. */
export function EditablePage({ page }: { page: Page }) {
  const { imageUrls } = useEditorContext();
  const diary = useEditor((s) => s.doc.diary);
  const allItems = useEditor((s) => s.doc.items);
  const items = useMemo(
    () => pageItems({ items: allItems }, page.id),
    [allItems, page.id],
  );

  return (
    <div className="relative" data-editable-page={page.id}>
      <PageRenderer
        page={page}
        items={items}
        theme={diary.theme}
        pageSize={diary.pageSize}
        imageUrls={imageUrls}
      />
      <SelectionLayer pageId={page.id} items={items} />
    </div>
  );
}
