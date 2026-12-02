"use client";

import { Spread } from "@/components/diary/Spread";
import { useAutosave } from "@/lib/hooks/useAutosave";
import { EditablePage } from "./EditablePage";
import { useEditor, useEditorContext } from "./EditorContext";
import { ThumbnailStrip } from "./ThumbnailStrip";
import { Toolbar } from "./Toolbar";
import { useEditorKeyboard } from "./useEditorKeyboard";

export function EditorView() {
  const { store } = useEditorContext();
  const pages = useEditor((s) => s.doc.pages);
  const pageSize = useEditor((s) => s.doc.diary.pageSize);
  const pageIndex = useEditor((s) => s.pageIndex);
  const status = useAutosave(store);
  useEditorKeyboard(store);

  // Undo or delete can leave the index past the end.
  const index = Math.min(pageIndex, pages.length - 1);

  return (
    <main className="flex flex-1 flex-col gap-3 p-3 sm:p-4">
      <Toolbar status={status} pageIndex={index} />
      <Spread
        pages={pages}
        pageSize={pageSize}
        index={index}
        onIndexChange={(i) => {
          store.getState().select(null);
          store.getState().setPageIndex(i);
        }}
        renderPage={(page) => <EditablePage page={page} />}
        reservedHeight="19rem"
      />
      <ThumbnailStrip index={index} />
    </main>
  );
}
