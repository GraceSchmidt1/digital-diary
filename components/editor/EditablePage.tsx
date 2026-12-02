"use client";

import { useMemo, useState, type DragEvent } from "react";
import type { Page } from "@/lib/schema";
import { pageItems, type PlaceTarget } from "@/lib/editor/operations";
import { uploadPhotos } from "@/lib/editor/upload";
import { PageRenderer } from "@/components/diary/PageRenderer";
import { useEditor, useEditorContext } from "./EditorContext";
import { SelectionLayer } from "./SelectionLayer";

const hasFiles = (e: DragEvent) => e.dataTransfer.types.includes("Files");

/** A page in Edit mode: the shared PageRenderer with a selection layer on top. Accepts dropped photos. */
export function EditablePage({ page }: { page: Page }) {
  const { store } = useEditorContext();
  const images = useEditor((s) => s.images);
  const diary = useEditor((s) => s.doc.diary);
  const allItems = useEditor((s) => s.doc.items);
  const items = useMemo(
    () => pageItems({ items: allItems }, page.id),
    [allItems, page.id],
  );
  const [dropping, setDropping] = useState(false);
  const hiddenItemId = useEditor((s) => s.focusId ?? s.editingId);

  function onDrop(e: DragEvent<HTMLDivElement>) {
    if (!hasFiles(e)) return;
    e.preventDefault();
    setDropping(false);
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;

    // Topmost slot under the drop point (rotation ignored).
    const slot = items.findLast(
      (i) =>
        i.type === "slot" &&
        x >= i.x &&
        x <= i.x + i.w &&
        y >= i.y &&
        y <= i.y + i.h,
    );
    const target: PlaceTarget = slot
      ? { slotId: slot.id }
      : { point: { x, y } };
    void uploadPhotos(store, [...e.dataTransfer.files], page.id, target);
  }

  return (
    <div
      className={`relative ${dropping ? "outline-2 outline-offset-4 outline-sky-500 outline-dashed" : ""}`}
      data-editable-page={page.id}
      // Lets the editing layer size text relative to the page, like PageRenderer.
      style={{ containerType: "inline-size" }}
      onDragOver={(e) => {
        if (!hasFiles(e)) return;
        e.preventDefault();
        setDropping(true);
      }}
      onDragLeave={() => setDropping(false)}
      onDrop={onDrop}
    >
      <PageRenderer
        page={page}
        items={items}
        theme={diary.theme}
        pageSize={diary.pageSize}
        images={images}
        hiddenItemId={hiddenItemId}
      />
      <SelectionLayer pageId={page.id} items={items} />
    </div>
  );
}
