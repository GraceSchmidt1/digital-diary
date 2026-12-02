"use client";

import Link from "next/link";
import { useMemo } from "react";
import { EditorProvider } from "@/components/editor/EditorContext";
import { EditorView } from "@/components/editor/EditorView";
import { useDiaryDoc } from "@/lib/hooks/useDiary";
import { createEditorStore } from "@/lib/store/editorStore";

/** Loads a diary and opens it in the editor. */
export function DiaryView({ id }: { id: string }) {
  const state = useDiaryDoc(id);
  const editor = useMemo(
    () =>
      state.status === "ready"
        ? { store: createEditorStore(state.doc), imageUrls: state.imageUrls }
        : null,
    [state],
  );

  if (state.status === "loading") {
    return <p className="p-6 text-stone-500">Loading…</p>;
  }
  if (!editor) {
    return (
      <p className="p-6">
        {state.status === "missing"
          ? "This diary doesn't exist."
          : "Something went wrong loading this diary."}{" "}
        <Link href="/library" className="underline">
          Back to library
        </Link>
      </p>
    );
  }

  return (
    <EditorProvider value={editor}>
      <EditorView />
    </EditorProvider>
  );
}
